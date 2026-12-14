import {
  announce, bindDrag, bindDragPreview, createChange, createGridFocus, createSelection, css, definePrimitive,
  dispatch, dragThreshold, keepFocus, pageLocale, prepareAnnouncements, type DragPreview as PointerCopy, type GridCell,
} from "@ui-sdk/core"
import { addDays, daysBetween, isISODate } from "@ui-sdk/core/date"
import {
  civilAt, dayStart, isTimeZone, parseInstant, periodRange, resolveWall,
  stepDate, wallAt, type CivilRange, type View,
} from "$lib/components/keyframery/core/event-calendar-date-core"
import {
  eventsIntersect, normalizeEvent, visibleEventsInRange,
  type CalendarEvent, type ChangeResult, type EventInput, type Mutation, type RemoveScope,
} from "$lib/components/keyframery/core/event-calendar-layout-core"

import {
  calendarSettings, clampDate, describeChange, entryLabel, isDateAvailable, type EventCalendarOptions, type LedgerOptions,
  type RangeChange,
} from "$lib/components/keyframery/core/event-calendar-settings-core"
import type { DragPreview } from "$lib/components/keyframery/core/event-calendar-model-core"

export type * from "$lib/components/keyframery/core/event-calendar-layout-core"
export type * from "$lib/components/keyframery/core/event-calendar-settings-core"
export { calendarSettings, clampDate, dateList, describeChange, displayDates, entryLabel, isDateAvailable } from "$lib/components/keyframery/core/event-calendar-settings-core"
export type { DragPreview, Ghost, GhostPlace } from "$lib/components/keyframery/core/event-calendar-model-core"
export type { CivilRange, View } from "$lib/components/keyframery/core/event-calendar-date-core"

export const calendarViews = ["month", "week", "day", "agenda", "year"] as const
type Input = { reason: string; event?: Event }
const imperative: Input = { reason: "imperative" }
const emptyEvents: readonly CalendarEvent[] = []
const emptyRange: CivilRange = { start: "", end: "" }
const allowed = (options: EventCalendarOptions) => options.availableViews?.filter((view) => calendarViews.includes(view)) || calendarViews
const initialView = (options: EventCalendarOptions) => {
  const views = allowed(options)
  const preferred = options.view ?? options.defaultView ?? "week"
  return views.includes(preferred) ? preferred : views[0] ?? "week"
}

export function rangeOf(date: string, view: View, compact: boolean, options: EventCalendarOptions, inheritedLocale: string): RangeChange {
  const { timeZone, weekStartsOn, agendaDays } = calendarSettings(options, inheritedLocale)
  const fetchRange = date ? periodRange(date, view, weekStartsOn, agendaDays, options.fixedWeeks ?? true) : emptyRange
  const visibleRange = date && compact && view === "week" ? { start: date, end: addDays(date, 1) } : fetchRange
  return { visibleRange, fetchRange, view, timeZone }
}

const sameRange = (a: CivilRange, b: CivilRange) => a.start === b.start && a.end === b.end
const reject = (message: string): ChangeResult => ({ accepted: false, message })
const accepted: ChangeResult = { accepted: true }

export function validateMutation(
  mutation: Mutation, events: readonly CalendarEvent[], options: EventCalendarOptions, phase: "preview" | "commit",
): ChangeResult {
  const before = "before" in mutation ? mutation.before : undefined
  if (options.editable === false || options.canEditEvent?.(mutation.kind, before) === false) {
    return reject("You don’t have permission to change this event.")
  }
  const zone = options.timeZone ?? "UTC"
  if (!isTimeZone(zone)) return reject("The calendar’s time zone is unavailable.")
  if ("after" in mutation) {
    const event = mutation.after
    const normalized = normalizeEvent(event)
    if (!normalized) return reject("Enter a title and a valid start and end.")
    if (mutation.kind === "create" && events.some((item) => item.id === event.id)) return reject("This event ID already exists.")
    const first = event.allDay ? event.start : civilAt(parseInstant(event.start), zone)
    const last = event.allDay ? addDays(event.end, -1) : civilAt(parseInstant(event.end) - 1, zone)
    if (clampDate(first, options) !== first || clampDate(last, options) !== last) return reject("Choose a time inside the scheduling dates.")
    if (options.allowOverlap === false && events.some((item) =>
      item.id !== event.id && item.calendarId === event.calendarId && eventsIntersect(item, event))) {
      return reject("This event overlaps another event in the same calendar.")
    }
  }
  const result = options.validate?.(mutation, { phase, events, timeZone: zone })
  return result === undefined || result === true ? accepted : reject(result.message)
}

/* The loaded events a removal takes. Without a series, or for "this", only the event itself. */
export function removalTargets(events: readonly CalendarEvent[], event: CalendarEvent, scope: RemoveScope = "this") {
  const series = event.occurrence
  if (scope === "this" || !series) return events.filter((item) => item.id === event.id)
  const from = parseInstant(series.originalStart)
  return events.filter((item) => item.id === event.id || item.occurrence?.seriesId === series.seriesId
    && (scope === "all" || parseInstant(item.occurrence.originalStart) >= from))
}

export function applyMutation(events: readonly CalendarEvent[], mutation: Mutation): readonly CalendarEvent[] {
  if (mutation.kind === "create") return [...events, mutation.after]
  if (mutation.kind === "remove") {
    const gone = new Set(removalTargets(events, mutation.before, mutation.scope).map((event) => event.id))
    return events.filter((event) => event.id !== mutation.id && !gone.has(event.id))
  }
  return events.map((event) => event.id === mutation.id ? mutation.after : event)
}

export function moveTiming(event: CalendarEvent, start: string, end?: string): CalendarEvent | null {
  if (end !== undefined) return normalizeEvent({ ...event, start, end })
  if (event.allDay) {
    if (!isISODate(start)) return null
    return normalizeEvent({ ...event, start, end: addDays(start, daysBetween(event.start, event.end)) })
  }
  const ms = parseInstant(start)
  if (!Number.isFinite(ms)) return null
  return normalizeEvent({ ...event, start, end: new Date(ms + parseInstant(event.end) - parseInstant(event.start)).toISOString() })
}

export function shiftCivil(event: CalendarEvent, delta: number, zone: string, edge?: "start" | "end") {
  function shift(value: string) {
    if (event.allDay) return addDays(value, delta)
    const before = wallAt(parseInstant(value), zone)
    const matches = resolveWall(addDays(before.date, delta), before.minute, zone)
    const candidate = matches.find((ms) => wallAt(ms, zone).offset === before.offset) ?? matches[0]
    return candidate === undefined ? null : new Date(candidate).toISOString()
  }
  const start = edge === "end" ? event.start : shift(event.start)
  const end = edge === "start" ? event.end : shift(event.end)
  return start && end ? normalizeEvent({ ...event, start, end }) : null
}

const ledgerOptions = ({ events, defaultEvents, onEventsChange }: LedgerOptions): LedgerOptions => ({ events, defaultEvents, onEventsChange })

const ledger = definePrimitive({
  name: "event-calendar-ledger",
  options: { events: "list", defaultEvents: "list", onEventsChange: "callback" },
  controlled: ["events"],
  state: (options: LedgerOptions) => ({ events: options.events ?? options.defaultEvents ?? emptyEvents }),
  sync: ({ events }) => events === undefined ? {} : { events },
  api: (context) => {
    const change = createChange(context)
    return { commit: (mutation: Mutation, input: Input) =>
      change("events", applyMutation(context.store.get().events, mutation), { ...input, mutation }) }
  },
  slots: (slot) => ({ root: slot({ attrs: () => ({ "data-agent-hidden": "", hidden: "" }) }) }),
  agent: { actions: [], secret: true },
})

export type ScheduleCell = { value: string; row: number; col: number; date: string; instant?: number; unavailable?: boolean }
export type EditMode = "move" | "start" | "end"
type Editor = { draft: EventInput; id?: string; kind: "create" | "update" | "move" | "resize" }
type Overlay =
  | { kind: "details"; id: string }
  | { kind: "remove"; event: CalendarEvent; scope: RemoveScope; from: "details" | "event" }
  | { kind: "overflow"; date: string; ids: readonly string[] }
  | { kind: "editor"; editor: Editor }
  | { kind: "date" | "filters" }
type CalendarState = RangeChange & {
  date: string
  selectedEventId: string | null
  visibleCalendarIds: readonly string[] | null
  compact: boolean
  inheritedLocale: string
  now: number
  options: EventCalendarOptions
  events: readonly CalendarEvent[]
  active: GridCell | null
  yearDay: string | null
  overlay: Overlay | null
  error?: string
  direction: "forward" | "backward" | "view" | "none"
  sequence: number
  selectedKeys: string[]
  keyboardDraft: { anchor: ScheduleCell; target: ScheduleCell } | null
  keyboardEdit: { original: CalendarEvent; candidate: CalendarEvent; mode: EditMode } | null
  dragPreview: DragPreview | null
  lifted: string | null
  /* The last confirmed removal, kept so it can be undone; `sequence` tells two removals apart. */
  removal: { events: readonly CalendarEvent[]; sequence: number } | null
}

function emptyDraft(anchor: ScheduleCell, target: ScheduleCell, duration: number, snap: number): EventInput {
  if (anchor.instant === undefined || target.instant === undefined) {
    const start = anchor.date < target.date ? anchor.date : target.date
    const end = addDays(anchor.date > target.date ? anchor.date : target.date, 1)
    return { title: "", allDay: true, start, end }
  }
  const start = Math.min(anchor.instant, target.instant)
  const end = Math.max(anchor.instant, target.instant) + (anchor.value === target.value ? duration : snap) * 60_000
  return { title: "", allDay: false, start: new Date(start).toISOString(), end: new Date(end).toISOString() }
}

function selectedRange(cell: ScheduleCell, draft: CalendarState["keyboardDraft"]) {
  if (!draft) return undefined
  const { anchor, target } = draft
  const { instant } = cell
  if (anchor.instant !== undefined && target.instant !== undefined) return String(instant !== undefined
    && instant >= Math.min(anchor.instant, target.instant) && instant <= Math.max(anchor.instant, target.instant))
  return String(instant === undefined && cell.date >= (anchor.date < target.date ? anchor.date : target.date)
    && cell.date <= (anchor.date > target.date ? anchor.date : target.date))
}

function initialState(options: EventCalendarOptions): CalendarState {
  const view = initialView(options)
  const seed = options.date ?? options.defaultDate
  const date = seed && isISODate(seed) ? clampDate(seed, options) : ""
  const inheritedLocale = "en-US"
  const selectedEventId = options.selectedEventId === undefined ? options.defaultSelectedEventId ?? null : options.selectedEventId
  return {
    ...rangeOf(date, view, false, options, inheritedLocale), options, date, inheritedLocale,
    selectedEventId,
    visibleCalendarIds: options.visibleCalendarIds === undefined ? options.defaultVisibleCalendarIds ?? null : options.visibleCalendarIds,
    compact: false, now: options.initialNow ? parseInstant(options.initialNow) : NaN,
    events: options.events ?? options.defaultEvents ?? emptyEvents,
    active: null, yearDay: null, selectedKeys: selectedEventId ? [selectedEventId] : [], overlay: null, error: undefined, direction: "none", sequence: 0,
    keyboardDraft: null, keyboardEdit: null, dragPreview: null, lifted: null, removal: null,
  }
}

export const eventCalendar = definePrimitive({
  name: "event-calendar",
  options: {
    view: "string", defaultView: "string", onViewChange: "callback",
    date: "string", defaultDate: "string", onDateChange: "callback",
    selectedEventId: "value", defaultSelectedEventId: "value", onSelectedEventIdChange: "callback",
    visibleCalendarIds: "value", defaultVisibleCalendarIds: "value", onVisibleCalendarIdsChange: "callback",
    events: "list", defaultEvents: "list", onEventsChange: "callback",
    label: "string", timeZone: "string", locale: "string", hourCycle: "string", weekStartsOn: "number",
    availableViews: "list", calendars: "list", categories: "list", workingHours: "list", backgroundRanges: "list",
    minDate: "string", maxDate: "string", initialScrollTime: "string",
    snapMinutes: "number", defaultDurationMinutes: "number", agendaDays: "number", eventLimit: "number", monthEventLimit: "number", monthOverflow: "value", timeEventLimit: "number",
    showNow: "boolean", showWeekends: "boolean", showWeekNumbers: "boolean", fixedWeeks: "boolean",
    allowOverlap: "boolean", editable: "boolean", density: "string", presentation: "string", busy: "boolean",
    initialNow: "string", eventStatuses: "value", validate: "action", canEditEvent: "action",
    getEventId: "action", eventFilter: "action", onVisibleRangeChange: "callback",
    onEventActivate: "callback", onEditSeriesRequest: "callback", agentEventLabel: "action",
  },
  controlled: ["view", "date", "selectedEventId", "visibleRange", "timeZone"],
  state: initialState,
  sync: (options) => ({
    options,
    ...(options.view === undefined ? {} : { view: initialView(options) }),
    ...(options.date === undefined || !isISODate(options.date) ? {} : { date: clampDate(options.date, options) }),
    ...(options.selectedEventId === undefined ? {} : { selectedEventId: options.selectedEventId }),
    ...(options.visibleCalendarIds === undefined ? {} : { visibleCalendarIds: options.visibleCalendarIds }),
    ...(options.events === undefined ? {} : { events: options.events }),
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    // The ledger never binds into the exposed calendar tree. Its deltas stay on its own instance.
    const privateLedger = ledger({ ...ledgerOptions(context.options()), id: context.id + "-ledger" })
    context.onDestroy(() => privateLedger.destroy())
    context.onOptions((options) => { privateLedger.setOptions({ ...ledgerOptions(options), id: context.id + "-ledger" }) })

    let root: HTMLElement | undefined
    let stopDrag: (() => void) | undefined
    let suppressClick = false
    let lastRange: RangeChange | undefined
    let previousDate = store.get().date
    let previousView = store.get().view
    let pendingInput = imperative
    let restoreTo: HTMLElement | null = null
    let settleTimer: ReturnType<typeof setTimeout> | undefined
    context.onDestroy(() => clearTimeout(settleTimer))
    const coordinates = new Map<string, ScheduleCell>()
    const cellKey = ({ row, col }: GridCell) => `${row}:${col}`
    let dimension = { rows: 1, cols: 1 }
    let actionCell: HTMLElement | undefined
    let selectionAccepted = false

    function say(message: string) {
      if (root) announce(message, { doc: root.ownerDocument })
    }
    function report(message: string) {
      store.set({ error: message })
      say(message)
      return reject(message)
    }
    function setOverlay(overlay: Overlay | null) {
      if (overlay && !store.get().overlay) restoreTo = root?.ownerDocument.activeElement as HTMLElement | null
      store.set({ overlay, error: undefined })
      if (!overlay && restoreTo) {
        const target = restoreTo
        restoreTo = null
        const eventId = target.dataset.eventId
        queueMicrotask(() => {
          // An edited event renders anew at its new time, so look it up again by id; a removed one
          // hands focus to the grid's roving cell.
          const again = eventId && !target.isConnected ? eventElement(eventId) : undefined
          const fallback = root?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"],[data-slot="event-calendar-date-trigger"]')
          if (!root?.contains(root.ownerDocument.activeElement)) (target.isConnected ? target : again ?? fallback)?.focus({ preventScroll: true })
          // Frameworks that render a task later get one more chance to land on the event itself.
          if (again === undefined && eventId && !target.isConnected) keepFocus(() => eventElement(eventId) ?? undefined)
        })
      }
    }
    // A following adapter can deliver pending options synchronously inside store.set,
    // before the new range lands. Do not re-enter with that intermediate snapshot.
    let syncingRange = false
    function syncRange() {
      if (syncingRange) return
      syncingRange = true
      try { updateRange() } finally { syncingRange = false }
    }
    function updateRange() {
      const state = store.get()
      const next = rangeOf(state.date, state.view, state.compact, state.options, state.inheritedLocale)
      const changed = previousDate !== state.date || previousView !== state.view
      const direction = previousView !== state.view ? "view" : previousDate < state.date ? "forward" : "backward"
      previousDate = state.date
      previousView = state.view
      const selectionChanged = state.selectedKeys[0] !== (state.selectedEventId ?? undefined)
      if (selectionChanged || changed || next.timeZone !== state.timeZone || !sameRange(next.visibleRange, state.visibleRange) || !sameRange(next.fetchRange, state.fetchRange)) {
        store.set({
          ...(selectionChanged ? { selectedKeys: state.selectedEventId ? [state.selectedEventId] : [] } : {}),
          visibleRange: next.visibleRange, fetchRange: next.fetchRange, timeZone: next.timeZone,
          ...(changed ? { direction, sequence: state.sequence + 1, active: null, yearDay: null, keyboardDraft: null } : {}),
        })
      }
      if (root && next.visibleRange.start && (!lastRange || lastRange.view !== next.view || lastRange.timeZone !== next.timeZone
        || !sameRange(lastRange.visibleRange, next.visibleRange) || !sameRange(lastRange.fetchRange, next.fetchRange))) {
        lastRange = next
        dispatch(context, "onVisibleRangeChange", next, pendingInput)
      }
    }

    function visibleEvents(range = store.get().visibleRange) {
      const state = store.get()
      return visibleEventsInRange(state.events, range, state.timeZone, state.visibleCalendarIds, context.options().eventFilter)
    }
    function visibleAgentItems() {
      const state = store.get()
      const { locale } = calendarSettings(state.options, state.inheritedLocale)
      return visibleEvents().flatMap((event) => {
        const label = state.options.agentEventLabel
          ? state.options.agentEventLabel(event) : entryLabel(event, state.timeZone, locale, state.options.hourCycle)
        return label === null ? [] : [{ value: event.id, label }]
      })
    }
    function find(id: string) { return store.get().events.find((event) => event.id === id) }
    function agentFind(id: string) {
      return visibleAgentItems().some((item) => item.value === id) ? find(id) : undefined
    }
    function select(id: string, input: Input) {
      const event = find(id)
      if (!event || !visibleEvents().some((item) => item.id === id)) return reject("Navigate to the event’s date first.")
      if (store.get().selectedEventId !== id) {
        selectionAccepted = false
        selection.choose(id, input)
        if (!selectionAccepted) return reject("Selection was declined.")
      }
      if (dispatch(context, "onEventActivate", event, input)) return reject("Opening this event was declined.")
      setOverlay({ kind: "details", id })
      return accepted
    }
    function request(action: () => ChangeResult) {
      if (store.get().error !== undefined) store.set({ error: undefined })
      return action()
    }
    function setView(view: View, input = imperative) {
      if (!allowed(context.options()).includes(view)) return reject("Choose an available calendar view.")
      pendingInput = input
      if (view !== store.get().view && !change("view", view, input)) return reject("The view change was declined.")
      return accepted
    }
    function setDate(date: string, input = imperative) {
      if (typeof date !== "string" || !isISODate(date)) return reject("Use a valid calendar date.")
      const bounded = clampDate(date, context.options())
      pendingInput = input
      if (store.get().date !== bounded && !change("date", bounded, input)) return reject("The date change was declined.")
      return accepted
    }
    function step(delta: number, input = imperative) {
      const state = store.get()
      if (!state.date) return reject("The calendar is loading.")
      const { agendaDays } = calendarSettings(state.options, state.inheritedLocale)
      return setDate(stepDate(state.date, state.view, delta, agendaDays), input)
    }
    function today(input = imperative) {
      const { timeZone, now } = store.get()
      return isTimeZone(timeZone) ? setDate(civilAt(context.options().initialNow && Number.isFinite(now) ? now : Date.now(), timeZone), input)
        : reject("The calendar’s time zone is unavailable.")
    }
    function drill(date: string, input: Input) {
      const view = allowed(context.options()).includes("day") ? "day" : "month"
      if (setDate(date, input).accepted) setView(view, input)
    }
    function commit(mutation: Mutation, input: Input) {
      const valid = validateMutation(mutation, store.get().events, context.options(), "commit")
      if (!valid.accepted) return report(valid.message)
      if (!privateLedger.api.commit(mutation, input)) return report("The application declined the change.")
      store.set({ events: privateLedger.get().events, error: undefined })
      if (mutation.kind === "remove" || mutation.kind === "create" || mutation.kind === "update") {
        say(mutation.kind === "remove" ? "Event removed from the schedule." : "Schedule change requested.")
      }
      return accepted
    }
    function create(draft: EventInput, input: Input) {
      if (!draft || typeof draft !== "object") return report("Provide the event’s title and times.")
      const id = context.options().getEventId?.() ?? globalThis.crypto.randomUUID()
      const after = normalizeEvent({ ...draft, id })
      return after ? commit({ kind: "create", id, after }, input) : report("Enter a title and a valid start and end.")
    }
    function eventElement(id: string) {
      return Array.from(root?.querySelectorAll<HTMLElement>('[data-slot="event-calendar-event"]') ?? [])
        .find((element) => element.dataset.eventId === id)
    }
    function update(before: CalendarEvent, after: CalendarEvent | null, kind: "update" | "move" | "resize", input: Input, mode?: EditMode) {
      if (!after) return report("Choose a valid start and end for the event.")
      const focused = root?.ownerDocument.activeElement
      const hadFocus = Boolean(focused && (focused === root || root?.contains(focused)))
      const result = commit({ kind, id: before.id, before, after }, input)
      if (result.accepted && kind !== "update") {
        const state = store.get()
        const { locale } = calendarSettings(state.options, state.inheritedLocale)
        const change = mode ?? (kind === "move" ? "move" : parseInstant(after.start) !== parseInstant(before.start) ? "start" : "end")
        say(describeChange(before, after, change, state.timeZone, locale, state.options.hourCycle).sentence)
      }
      // Focus follows the event to its new day and time, and comes back to it after a rollback.
      if (hadFocus) keepFocus(() => eventElement(before.id))
      return result
    }
    /* Motion runs at the page's --kf-speed; reduced motion runs none of it. */
    function motionSpeed() {
      const view = root?.ownerDocument.defaultView
      if (!root || !view || view.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return 0
      const speed = Number.parseFloat(view.getComputedStyle(root).getPropertyValue("--kf-speed"))
      return Number.isFinite(speed) && speed > 0 ? speed : 1
    }
    function eventElements(id: string) {
      return Array.from(root?.querySelectorAll<HTMLElement>('[data-slot="event-calendar-event"]') ?? [])
        .filter((element) => element.dataset.eventId === id)
    }
    /* While set, the cards beside a removed or restored event glide to their new lanes instead of jumping. */
    function settle(speed: number) {
      if (!root || !speed) return
      root.setAttribute("data-settling", "")
      clearTimeout(settleTimer)
      settleTimer = setTimeout(() => root?.removeAttribute("data-settling"), 420 * speed)
    }
    /* A removed card leaves as a copy that collapses where it stood, so the change reads in place. */
    function leave(ids: readonly string[], speed: number) {
      if (!speed) return () => {}
      const copies = ids.flatMap((id) => eventElements(id)).flatMap((element) => {
        const parent = element.parentElement
        if (!parent) return []
        const copy = element.cloneNode(true) as HTMLElement
        for (const name of ["data-event-id", "id"]) copy.removeAttribute(name)
        copy.setAttribute("data-slot", "event-calendar-leaving")
        copy.setAttribute("aria-hidden", "true")
        copy.setAttribute("data-agent-hidden", "")
        copy.tabIndex = -1
        copy.inert = true
        return [{ parent, copy }]
      })
      return () => {
        for (const { parent, copy } of copies) {
          parent.append(copy)
          const drop = () => copy.remove()
          copy.addEventListener("animationend", drop, { once: true })
          setTimeout(drop, 600 * speed)
        }
      }
    }
    function arrive(ids: readonly string[], speed: number) {
      if (!speed) return
      requestAnimationFrame(() => {
        for (const element of ids.flatMap((id) => eventElements(id))) {
          element.setAttribute("data-entering", "")
          element.addEventListener("animationend", () => element.removeAttribute("data-entering"), { once: true })
        }
      })
    }
    function requestRemove(shown: CalendarEvent, _input: Input, from: "details" | "event" = "event") {
      // Hold the stored record, not the display copy, so a later edit by someone else is caught at confirm.
      const event = find(shown.id) ?? shown
      const result = validateMutation({ kind: "remove", id: event.id, before: event }, store.get().events, context.options(), "preview")
      if (result.accepted) setOverlay({ kind: "remove", event, scope: "this", from })
      return result
    }
    function setRemoveScope(scope: RemoveScope) {
      const { overlay } = store.get()
      if (overlay?.kind === "remove" && overlay.event.occurrence && overlay.scope !== scope) store.set({ overlay: { ...overlay, scope } })
    }
    /* Cancelling a removal asked for from the details goes back to them. */
    function cancelRemove() {
      const { overlay } = store.get()
      if (overlay?.kind !== "remove") return
      if (overlay.from === "details" && find(overlay.event.id)) store.set({ overlay: { kind: "details", id: overlay.event.id }, error: undefined })
      else setOverlay(null)
    }
    function confirmRemove(input: Input) {
      const { overlay, events } = store.get()
      if (overlay?.kind !== "remove") return reject("Open an event removal request first.")
      const before = find(overlay.event.id)
      if (before !== overlay.event) return report("This event changed. Reopen it before removing it.")
      const scope = overlay.event.occurrence ? overlay.scope : "this"
      const gone = removalTargets(events, before, scope)
      const speed = motionSpeed()
      const place = leave(gone.map((event) => event.id), speed)
      settle(speed)
      const result = commit({ kind: "remove", id: before.id, before, ...(scope === "this" ? {} : { scope }) }, input)
      if (result.accepted) {
        place()
        const { selectedEventId, removal } = store.get()
        if (selectedEventId && gone.some((event) => event.id === selectedEventId)) change("selectedEventId", null, input)
        store.set({ removal: { events: gone, sequence: (removal?.sequence ?? 0) + 1 } })
        setOverlay(null)
      }
      return result
    }
    /* Puts the last removal back where it was, with the same motion played in reverse. */
    function undoRemove(input: Input = { reason: "remove-undo" }) {
      const { removal } = store.get()
      if (!removal) return reject("There is no removal to undo.")
      const speed = motionSpeed()
      settle(speed)
      const restored: string[] = []
      for (const event of removal.events) {
        if (find(event.id)) continue
        const valid = validateMutation({ kind: "create", id: event.id, after: event }, store.get().events, context.options(), "commit")
        if (!valid.accepted) return report(valid.message)
        if (!privateLedger.api.commit({ kind: "create", id: event.id, after: event }, input)) return report("The application declined the change.")
        store.set({ events: privateLedger.get().events, error: undefined })
        restored.push(event.id)
      }
      store.set({ removal: null })
      say(restored.length === 1 ? "Event restored." : `${restored.length} events restored.`)
      arrive(restored, speed)
      return accepted
    }
    function newEvent(cell?: ScheduleCell, target = cell) {
      const state = store.get()
      if (!state.date || !isTimeZone(state.timeZone)) return
      if (context.options().editable === false || context.options().canEditEvent?.("create") === false) return
      const { duration, snapMinutes } = calendarSettings(state.options, state.inheritedLocale)
      const defaultInstant = resolveWall(state.date, 9 * 60, state.timeZone)[0]
      const fallback = { value: state.date, row: 0, col: 0, date: state.date,
        instant: state.view === "month" || state.view === "year" ? undefined : defaultInstant }
      const draft = emptyDraft(cell ?? fallback, target ?? fallback, duration, snapMinutes)
      setOverlay({ kind: "editor", editor: { draft, kind: "create" } })
      store.set({ keyboardDraft: null })
    }
    function edit(id: string, mode: Editor["kind"] = "update") {
      const event = find(id)
      if (event && context.options().editable !== false && context.options().canEditEvent?.(mode, event) !== false) {
        setOverlay({ kind: "editor", editor: { draft: event, id, kind: mode } })
      }
    }
    function save(draft: EventInput, event?: Event) {
      const { overlay } = store.get()
      if (overlay?.kind !== "editor") return reject("Open the event editor first.")
      const { id, kind } = overlay.editor
      const input = { reason: "editor-save", event }
      const before = id ? find(id) : undefined
      const result = kind === "create" ? create(draft, input)
        : before ? update(before, normalizeEvent({ ...before, ...draft, id: before.id }), kind, input)
          : report("This event is no longer available.")
      if (result.accepted) setOverlay(null)
      return result
    }
    function showOverflow(date: string, ids: readonly string[]) {
      setOverlay({ kind: "overflow", date, ids: [...new Set(ids)] })
    }
    function toggleCalendar(id: string, input: Input) {
      const state = store.get()
      const all = (state.options.calendars ?? []).map((calendar) => calendar.id)
      const prior = state.visibleCalendarIds ?? all
      change("visibleCalendarIds", prior.includes(id) ? prior.filter((value) => value !== id) : [...prior, id], input)
    }

    const selection = createSelection(context, {
      key: "selectedKeys",
      set: (keys, details) => {
        const changed = change("selectedEventId", keys[0] ?? null, details)
        selectionAccepted = changed
        return changed
      },
      order: () => visibleEvents().map((event) => event.id),
    })
    const grid = createGridFocus(context, {
      key: "active", rows: () => dimension.rows, cols: () => dimension.cols, pageSize: () => 12,
      disabled: (cell) => coordinates.get(cellKey(cell))?.unavailable === true,
      onMove: (cell, details) => {
        const current = coordinates.get(cellKey(cell))
        const from = details.from && coordinates.get(cellKey(details.from))
        const draft = store.get().keyboardDraft
        if (current && (draft || (details.shift && from))) {
          store.set({ keyboardDraft: { anchor: draft?.anchor ?? from ?? current, target: current } })
          say(`Range through ${current.date}`)
        }
      },
    })

    function bindCell(el: HTMLElement, props: ScheduleCell) {
      const key = cellKey(props)
      coordinates.set(key, props)
      const cleanup = grid.bind(el, props)
      return () => {
        cleanup()
        if (coordinates.get(key) === props) coordinates.delete(key)
      }
    }
    function activateMore(date: string, ids: readonly string[], hasMoreButton = true) {
      const { view, options } = store.get()
      if (view === "month" && hasMoreButton && options.monthOverflow) options.monthOverflow.open(date)
      else showOverflow(date, ids)
    }
    function cellActions(el: HTMLElement, cell: ScheduleCell, event: KeyboardEvent) {
      if (actionCell && (event.key === "Escape" || event.key === "F2" || event.key === "Tab")) {
        const owner = actionCell
        actionCell = undefined
        owner.focus()
        if (event.key !== "Tab") event.preventDefault()
        return
      }
      if (actionCell && /^Arrow/.test(event.key)) {
        const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"))
        const index = buttons.indexOf(el.ownerDocument.activeElement as HTMLButtonElement)
        const delta = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1
        buttons[(index + delta + buttons.length) % buttons.length]?.focus()
        event.preventDefault()
        return
      }
      if (event.target !== el || event.defaultPrevented) return
      keydown(event)
      if (event.defaultPrevented) return
      const state = store.get()
      const draft = state.keyboardDraft
      if (event.key === "Escape" && draft) {
        store.set({ keyboardDraft: null })
        grid.focus(draft.anchor, { reason: "item-press", event })
      } else if (event.key === " " && !cell.unavailable) {
        store.set({ keyboardDraft: { anchor: cell, target: cell } })
      } else if (event.key === "F2" && el.querySelector("button")) {
        actionCell = el
        el.querySelector("button")?.focus()
      } else if (event.key === "Enter" && !cell.unavailable) {
        const items = el.dataset.events ? JSON.parse(el.dataset.events) as string[] : []
        if (draft) newEvent(draft.anchor, draft.target)
        else if (items.length === 1 && items[0] !== undefined) select(items[0], { reason: "event-press", event })
        else if (items.length > 1) activateMore(cell.date, items,
          Boolean(state.options.monthOverflow && el.querySelector(':scope > [data-slot="event-calendar-more"]')))
        else newEvent(cell)
      } else if (state.view === "month" && (event.key === "PageUp" || event.key === "PageDown")) {
        step(event.key === "PageUp" ? -1 : 1, { reason: "keyboard-navigation", event })
        queueMicrotask(() => root?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus())
      } else {
        grid.keydown(event)
        return
      }
      event.preventDefault()
    }

    function editOnGrid(id: string, mode: EditMode) {
      const state = store.get()
      const event = find(id)
      if (!event) return
      const kind = mode === "move" ? "move" : "resize"
      if (state.options.editable === false || state.options.canEditEvent?.(kind, event) === false) return
      if (state.view === "agenda" || state.view === "year") return edit(id, kind)
      setOverlay(null)
      store.set({ keyboardEdit: { original: event, candidate: event, mode } })
      if (root) {
        eventElement(id)?.focus({ preventScroll: true })
        keepFocus(() => eventElement(id) ?? root?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]') ?? undefined)
      }
      say(`${mode === "move" ? "Move" : mode === "start" ? "Change the start of" : "Change the end of"} ${event.title}. Arrows change it, Enter applies, Escape cancels.`)
    }
    function keydown(event: KeyboardEvent) {
      const state = store.get()
      const draft = state.keyboardEdit
      if (!draft || event.defaultPrevented) return
      if (event.key === "Escape" || event.key === "Tab") {
        store.set({ keyboardEdit: null })
        say("Change cancelled.")
        if (event.key === "Escape") {
          event.preventDefault()
          if (root) keepFocus(() => eventElement(draft.original.id))
        }
        return
      }
      const { mode, original, candidate } = draft
      const kind = mode === "move" ? "move" : "resize"
      if (event.key === "Enter") {
        const reason = mode === "move" ? "keyboard-move" : `keyboard-resize-${mode}`
        if (candidate === original) {
          store.set({ keyboardEdit: null })
          say("No change.")
          event.preventDefault()
          return
        }
        const result = update(original, candidate, kind, { reason, event }, mode)
        if (result.accepted) store.set({ keyboardEdit: null })
        event.preventDefault()
        return
      }
      if (!/^Arrow/.test(event.key)) return
      const vertical = event.key === "ArrowUp" || event.key === "ArrowDown"
      const rtl = root ? getComputedStyle(root).direction === "rtl" : false
      const sign = vertical ? event.key === "ArrowUp" ? -1 : 1 : (event.key === "ArrowLeft") === rtl ? 1 : -1
      const edge = mode === "move" ? undefined : mode
      let after: CalendarEvent | null
      if (!vertical || state.view === "month" || candidate.allDay) {
        after = shiftCivil(candidate, sign * (vertical && state.view === "month" ? 7 : 1), state.timeZone, edge)
      } else {
        const { snapMinutes } = calendarSettings(state.options, state.inheritedLocale)
        const endpoint = edge ?? "start"
        const adjusted = new Date(parseInstant(candidate[endpoint]) + sign * snapMinutes * 60_000).toISOString()
        after = edge ? normalizeEvent({ ...candidate, [edge]: adjusted }) : moveTiming(candidate, adjusted)
      }
      if (after) {
        const preview = validateMutation({ kind, id: original.id, before: original, after }, state.events, state.options, "preview")
        if (preview.accepted) {
          store.set({ keyboardEdit: { ...draft, candidate: after }, error: undefined })
          const readout = describeChange(original, after, mode, state.timeZone, state.options.locale ?? state.inheritedLocale, state.options.hourCycle)
          say(`${readout.range}, ${readout.detail}`)
        } else report(preview.message)
      } else report("Choose a valid start and end for the event.")
      event.preventDefault()
    }

    function yearKeydown(event: KeyboardEvent, date: string) {
      const state = store.get()
      if (state.view !== "year" || !root) return
      const rtl = getComputedStyle(root).direction === "rtl"
      const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight"
      const forward = horizontal ? (event.key === "ArrowRight") !== rtl : event.key === "ArrowDown" || event.key === "PageDown"
      let next: string
      if (horizontal) next = addDays(date, forward ? 1 : -1)
      else if (event.key === "ArrowDown" || event.key === "ArrowUp") next = addDays(date, forward ? 7 : -7)
      else if (event.key === "PageDown" || event.key === "PageUp") next = stepDate(date, "month", forward ? 1 : -1, 7)
      else if (event.key === "Home") next = state.fetchRange.start
      else if (event.key === "End") next = addDays(state.fetchRange.end, -1)
      else return
      event.preventDefault()
      const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-slot="event-calendar-day-button"]:not([aria-disabled="true"])'))
      const button = buttons.find((item) => item.dataset.date === next)
        ?? (forward ? buttons.find((item) => (item.dataset.date ?? "") > next) : buttons.reverse().find((item) => (item.dataset.date ?? "") < next))
      const target = button?.dataset.date
      if (button && target) {
        store.set({ yearDay: target })
        button.focus()
      }
    }

    function cellAt(document: Document, x: number, y: number) {
      const element = document.elementsFromPoint(x, y).find((node) =>
        node instanceof HTMLElement && node.hasAttribute("data-calendar-coordinate") && root?.contains(node)) as HTMLElement | undefined
      const key = element?.dataset.calendarCoordinate
      return key ? { element, cell: coordinates.get(key) } : undefined
    }

    const holdMs = 350
    const holdSlop = 6
    let stopHold: (() => void) | undefined
    function speed() {
      const value = root ? parseFloat(getComputedStyle(root).getPropertyValue("--kf-speed")) : NaN
      return Number.isFinite(value) && value > 0 ? value : 1
    }

    // A touch on an event waits for a press-and-hold before it picks the event up, so a swipe still
    // scrolls the schedule. Handles and a mouse or pen start at once.
    function drag(event: PointerEvent, element: HTMLElement, source: ScheduleCell, id?: string, mode: EditMode = "move") {
      if (event.button !== 0) return
      const handle = element.matches('[data-slot*="resize"],[data-event-drag-handle]')
      if (event.pointerType !== "touch" || handle || !id) {
        if (event.pointerType === "touch" && !handle) return
        startDrag(event, element, source, id, mode)
        return
      }
      stopHold?.()
      const doc = element.ownerDocument
      const view = doc.defaultView ?? globalThis
      const x = event.clientX
      const y = event.clientY
      const cancel = () => {
        view.clearTimeout(timer)
        doc.removeEventListener("pointermove", moved, true)
        doc.removeEventListener("pointerup", cancel, true)
        doc.removeEventListener("pointercancel", cancel, true)
        stopHold = undefined
      }
      function moved(next: PointerEvent) {
        if (next.pointerId === event.pointerId && Math.hypot(next.clientX - x, next.clientY - y) > holdSlop) cancel()
      }
      const timer = view.setTimeout(() => {
        cancel()
        const blockScroll = (touch: Event) => { if (touch.cancelable) touch.preventDefault() }
        const blockMenu = (menu: Event) => menu.preventDefault()
        element.addEventListener("touchmove", blockScroll, { passive: false })
        element.addEventListener("contextmenu", blockMenu)
        store.set({ lifted: id })
        ;(view.navigator as Navigator | undefined)?.vibrate?.(8)
        say("Picked up. Drag to move, lift to drop.")
        startDrag(event, element, source, id, mode, 0, () => {
          element.removeEventListener("touchmove", blockScroll)
          element.removeEventListener("contextmenu", blockMenu)
        })
      }, holdMs * speed())
      doc.addEventListener("pointermove", moved, true)
      doc.addEventListener("pointerup", cancel, true)
      doc.addEventListener("pointercancel", cancel, true)
      stopHold = cancel
    }

    function startDrag(
      event: PointerEvent, element: HTMLElement, source: ScheduleCell, id?: string, mode: EditMode = "move",
      threshold = dragThreshold, cleanup?: () => void,
    ) {
      const underPointer = cellAt(element.ownerDocument, event.clientX, event.clientY)?.cell
      const origin = mode === "move" && id ? underPointer ?? source : source
      if (origin.unavailable || context.options().editable === false) { cleanup?.(); store.set({ lifted: null }); return }
      const state = store.get()
      const before = id ? find(id) : undefined
      const kind = !before ? "create" : mode === "move" ? "move" : "resize"
      if (state.options.canEditEvent?.(kind, before) === false) { cleanup?.(); store.set({ lifted: null }); return }
      const { snapMinutes, duration } = calendarSettings(state.options, state.inheritedLocale)
      let target: ScheduleCell | undefined
      let proposed: CalendarEvent | null = null
      let started = false
      let invalid = ""
      let shown = ""
      let copy: PointerCopy | undefined
      const canvas = root?.querySelector<HTMLElement>('[data-slot="event-calendar-preview"]')
      function clear() {
        if (canvas) canvas.hidden = true
        copy?.remove()
        copy = undefined
        delete element.dataset.dragging
        shown = ""
        store.set({ dragPreview: null, lifted: null })
      }
      // The readout changes once per snap: the preview is published only when the snapped range or its
      // verdict changes, never on every pointer move.
      function publish(after: CalendarEvent | null) {
        const key = after ? JSON.stringify([after.start, after.end, after.allDay, invalid]) : ""
        if (key === shown) return
        shown = key
        store.set({ dragPreview: after ? { id: before?.id ?? null, mode: before ? mode : "create", before: before ?? null, after, message: invalid } : null })
      }
      stopDrag?.()
      stopDrag = bindDrag(element, event, {
        threshold, cancelOnEscape: true,
        onStart: (start) => {
          started = true
          // Copy first, so the lifted copy doesn't carry the faded source style.
          if (!copy && before && mode === "move" && element.matches('[data-slot="event-calendar-event"]')) {
            copy = bindDragPreview(element, { x: event.clientX, y: event.clientY })
            copy.el.dataset.lifted = ""
            copy.move(start.clientX, start.clientY)
          }
          element.dataset.dragging = ""
        },
        onMove: ({ x, y }) => {
          copy?.move(x, y)
          const hit = cellAt(element.ownerDocument, x, y)
          target = hit?.cell
          const viewport = root?.querySelector<HTMLElement>('[data-slot="event-calendar-viewport"]')
          const bounds = viewport?.getBoundingClientRect()
          if (viewport && bounds && y >= bounds.top && y <= bounds.bottom) {
            if (y > bounds.bottom - 26) viewport.scrollTop += 14
            if (y < bounds.top + 26) viewport.scrollTop -= 14
          }
          invalid = ""
          proposed = null
          if (!target || target.unavailable) {
            if (canvas) canvas.hidden = true
            if (copy) copy.el.dataset.invalid = "true"
            publish(null)
            return
          }
          if (before) {
            const targetAnchor = target
            const originTime = origin.instant
            const targetTime = targetAnchor.instant
            if (originTime === undefined || targetTime === undefined || before.allDay) {
              if (mode === "move" && state.view !== "month" && before.allDay && targetTime !== undefined) {
                const days = daysBetween(before.start, before.end)
                const start = new Date(targetTime).toISOString()
                const end = days === 1 ? new Date(targetTime + duration * 60_000).toISOString()
                  : new Date(dayStart(addDays(targetAnchor.date, days), state.timeZone)).toISOString()
                proposed = normalizeEvent({ ...before, allDay: false, start, end })
              } else if (mode === "move" && state.view !== "month" && !before.allDay && targetTime === undefined) {
                const days = daysBetween(civilAt(parseInstant(before.start), state.timeZone), civilAt(parseInstant(before.end) - 1, state.timeZone)) + 1
                proposed = normalizeEvent({ ...before, allDay: true, start: targetAnchor.date, end: addDays(targetAnchor.date, days) })
              } else {
                proposed = shiftCivil(before, daysBetween(origin.date, targetAnchor.date), state.timeZone, mode === "move" ? undefined : mode)
              }
            } else {
              const raw = mode === "move" ? targetTime + parseInstant(before.start) - originTime
                : targetTime + (mode === "end" ? snapMinutes * 60_000 : 0)
              const instant = new Date(raw).toISOString()
              proposed = mode === "move" ? moveTiming(before, instant) : normalizeEvent({ ...before, [mode]: instant })
            }
            const result = proposed && validateMutation({ kind: mode === "move" ? "move" : "resize", id: before.id, before, after: proposed }, state.events, state.options, "preview")
            invalid = !result ? "Choose an available interval." : result.accepted ? "" : result.message
            if (copy) copy.el.dataset.invalid = invalid ? "true" : "false"
            publish(proposed ?? null)
          } else {
            const draft = emptyDraft(origin, target, duration, snapMinutes)
            publish({ ...draft, id: "", title: "" } as CalendarEvent)
          }
          // The landing ghost is drawn by the view from dragPreview, at the event's real new range.
          if (canvas) canvas.hidden = true
        },
        onEnd: (end, canceled) => {
          const settled = proposed
          clear()
          cleanup?.()
          stopDrag = undefined
          if (!started) return
          suppressClick = true
          setTimeout(() => { suppressClick = false }, 0)
          if (canceled) { say("Change cancelled."); return }
          if (!target || target.unavailable) return
          if (invalid) { report(invalid); return }
          if (before && find(before.id) === before) update(before, settled, mode === "move" ? "move" : "resize",
            { reason: mode === "move" ? "drag-move" : `drag-resize-${mode}`, event: end }, mode)
          if (!before) newEvent(origin, target)
        },
      })
      if (threshold === 0) {
        started = true
        if (before && mode === "move") {
          copy = bindDragPreview(element, { x: event.clientX, y: event.clientY })
          copy.el.dataset.lifted = ""
        }
        element.dataset.dragging = ""
      }
    }

    function bindRoot(el: HTMLElement) {
      root = el
      prepareAnnouncements(el.ownerDocument)
      const locale = pageLocale(el) ?? "en-US"
      store.set({ inheritedLocale: locale })
      const zone = store.get().timeZone
      const tick = () => {
        if (!context.options().initialNow) store.set({ now: Date.now() })
      }
      tick()
      if (!store.get().date && isTimeZone(zone)) today()
      const resize = () => {
        const compact = el.getBoundingClientRect().width < 660
        if (compact !== store.get().compact) store.set({ compact, active: null, keyboardDraft: null })
      }
      resize()
      const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize)
      observer?.observe(el)
      syncRange()
      const clock = setInterval(tick, 60_000)
      return () => { root = undefined; clearInterval(clock); observer?.disconnect(); stopDrag?.(); stopHold?.() }
    }

    const unlisten = store.subscribe(syncRange)
    context.onDestroy(unlisten)

    return {
      bindRoot, bindCell, grid, cellActions, keydown, yearKeydown, drag, activateMore,
      gridSize: (rows: number, cols: number) => { dimension = { rows, cols } },
      setView: (view: View, input = imperative) => request(() => setView(view, input)),
      setDate: (date: string, input = imperative) => request(() => setDate(date, input)),
      goTo: (date: string) => request(() => setDate(date)),
      next: () => request(() => step(1)), previous: () => request(() => step(-1)),
      today: (input = imperative) => request(() => today(input)), step, drill,
      selectEvent: (id: string) => request(() => agentFind(id) ? select(id, imperative) : reject("Navigate to the event’s date first.")),
      createEvent: (draft: EventInput) => request(() => {
        // Agent draft fields are deliberately restricted to the public scheduling data.
        if (!draft || typeof draft.title !== "string") return reject("Provide an event title.")
        const { title, start, end, calendarId, categoryId } = draft
        const publicFields = { title, start, end, calendarId, categoryId }
        if (draft.allDay === true) return create({ ...publicFields, allDay: true }, imperative)
        if (draft.allDay === false) return create({ ...publicFields, allDay: false, timeZone: draft.timeZone }, imperative)
        return reject("Specify whether the event is all day.")
      }),
      moveEvent: (id: string, start: string, end?: string) => request(() => {
        const before = agentFind(id)
        return before ? update(before, moveTiming(before, start, end), "move", imperative) : reject("Navigate to the event’s date first.")
      }),
      resizeEvent: (id: string, edges: { start?: string; end?: string }) => request(() => {
        const before = agentFind(id)
        if (!before) return reject("Navigate to the event’s date first.")
        if (!edges || (edges.start === undefined && edges.end === undefined)) return reject("Provide a start or end.")
        return update(before, normalizeEvent({ ...before, start: edges.start ?? before.start, end: edges.end ?? before.end }), "resize", imperative)
      }),
      removeEvent: (id: string) => request(() => {
        const event = agentFind(id)
        return event ? requestRemove(event, imperative) : reject("Navigate to the event’s date first.")
      }),
      visibleAgentItems, visibleEvents,
      setOverlay, select, requestRemove, confirmRemove, cancelRemove, setRemoveScope, undoRemove, edit, editOnGrid, save, showOverflow, newEvent, toggleCalendar, report,
      editSeries: (event: CalendarEvent, input: Input) => dispatch(context, "onEditSeriesRequest", event, input),
      clickCell: (cell: ScheduleCell, event: Event) => {
        if (suppressClick || cell.unavailable) return
        grid.focus(cell, { reason: "item-press", event })
        newEvent(cell)
      },
      deleteKey: (id: string, event: Event) => {
        const found = find(id)
        if (!found || store.get().keyboardEdit) return
        event.preventDefault()
        request(() => requestRemove(found, { reason: "remove-key", event }, "event"))
      },
      clickEvent: (id: string, event?: Event) => {
        if (!suppressClick) select(id, { reason: "event-press", event })
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "region",
      state: (state, { api }) => ({ ...state, api }),
      attrs: (state) => ({
        "aria-label": state.options.label ?? "Event calendar",
        "data-view": state.view, "data-date": state.date || undefined, "data-zone": state.timeZone,
        "data-compact": state.compact ? "" : undefined, "data-density": state.options.density ?? "comfortable",
        "data-snap": String(state.options.snapMinutes ?? 15), "data-overlap": state.options.allowOverlap !== false ? "allowed" : "blocked",
      }),
      bind: (el, part) => part.api.bindRoot(el),
      on: { keydown: (event, { api }) => api.keydown(event as KeyboardEvent) },
    }),
    toolbar: slot({}),
    heading: slot({ role: "heading", attrs: () => ({ "aria-level": "2", "aria-live": "polite" }) }),
    previous: slot({
      role: "button", focus: "native",
      attrs: () => ({ "aria-label": "Previous period", type: "button" }),
      press: ({ api }, event) => api.step(-1, { reason: "previous-press", event }),
    }),
    next: slot({
      role: "button", focus: "native",
      attrs: () => ({ "aria-label": "Next period", type: "button" }),
      press: ({ api }, event) => api.step(1, { reason: "next-press", event }),
    }),
    today: slot({
      role: "button", focus: "native", attrs: () => ({ type: "button" }),
      press: ({ api }, event) => api.today({ reason: "today-press", event }),
    }),
    "date-trigger": slot({
      role: "button", focus: "native",
      attrs: () => ({ type: "button", "aria-label": "Go to date", "aria-haspopup": "dialog" }),
      press: ({ api }) => api.setOverlay({ kind: "date" }),
    }),
    "view-trigger": slot({}),
    "filters-trigger": slot({
      role: "button", focus: "native", attrs: () => ({ type: "button", "aria-haspopup": "dialog" }),
      press: ({ api }) => api.setOverlay({ kind: "filters" }),
    }),
    create: slot({
      role: "button", focus: "native", attrs: () => ({ type: "button" }),
      present: (state) => state.options.editable !== false,
      press: ({ api }) => api.newEvent(),
    }),
    viewport: slot({ attrs: (state) => ({ "aria-busy": state.options.busy ? "true" : undefined }) }),
    "day-strip": slot({}),
    "day-button": slot<{ value: string }>({ props: { value: "string" },
      role: "button", focus: "native",
      attrs: (state, { props }) => ({
        type: "button", "aria-pressed": String(state.date === props.value),
        tabindex: state.view === "year" ? String(props.value === (state.yearDay ?? state.date) ? 0 : -1) : undefined, "data-date": props.value,
        "aria-current": Number.isFinite(state.now) && isTimeZone(state.timeZone) && civilAt(state.now, state.timeZone) === props.value ? "date" : undefined,
        "aria-disabled": isDateAvailable(props.value, state.options) ? undefined : "true",
      }),
      on: { keydown: (event, { props, api }) => api.yearKeydown(event as KeyboardEvent, props.value) },
      press: ({ props, api, store }, event) => {
        const state = store.get()
        if (!isDateAvailable(props.value, state.options)) return
        const input = { reason: "date-select", event }
        if (state.view === "week") api.setDate(props.value, input)
        else api.drill(props.value, input)
      },
    }),
    "time-rail": slot({ attrs: () => ({ "aria-hidden": "true" }) }),
    grid: slot<{ value: string; rows: number; cols: number }>({
      props: { value: "string", rows: "number", cols: "number" }, role: "grid", keys: { none: "The calendar cells handle grid navigation." },
      attrs: (_state, { props }) => ({ "aria-rowcount": String(props.rows + 1), "aria-colcount": String(props.cols) }),
      bind: (_el, part) => part.api.gridSize(part.props.rows, part.props.cols),
    }),
    row: slot<{ value: string }>({ props: { value: "string" }, role: "row" }),
    "column-header": slot<{ value: string }>({ props: { value: "string" }, role: "columnheader" }),
    cell: slot<ScheduleCell>({
      props: { value: "string", row: "number", col: "number", date: "string", instant: "number", unavailable: "boolean" },
      role: "gridcell", focus: "roving",
      attrs: (state, { props, api }) => ({
        tabindex: String(props.unavailable ? -1 : api.grid.tabIndex(state, props)),
        "data-calendar-coordinate": `${props.row}:${props.col}`,
        "data-date": props.date, "aria-disabled": props.unavailable ? "true" : undefined,
        "aria-selected": selectedRange(props, state.keyboardDraft),
      }),
      bind: (el, part) => part.api.bindCell(el, part.props),
      on: {
        keydown: (event, { props, api, el }) => { if (el) api.cellActions(el, props, event as KeyboardEvent) },
        pointerdown: (event, { props, api, el }) => { if (el && event.target === el) api.drag(event as PointerEvent, el, props) },
        click: (event, { props, api, el }) => { if (event.target === el) api.clickCell(props, event) },
      },
    }),
    "date-button": slot<{ value: string }>({ props: { value: "string" },
      role: "button", focus: "native",
      attrs: (state, { props }) => ({ type: "button", tabindex: "-1", "data-date": props.value,
        "aria-current": Number.isFinite(state.now) && isTimeZone(state.timeZone) && civilAt(state.now, state.timeZone) === props.value ? "date" : undefined }),
      press: ({ props, api }, event) => api.drill(props.value, { reason: "date-select", event }),
    }),
    event: slot<{ value: string; eventId: string; cell?: ScheduleCell }>({
      props: { value: "string", eventId: "string", cell: "value" },
      role: "button", focus: "native",
      attrs: (state, { props }) => ({
        type: "button", tabindex: props.cell ? "-1" : "0",
        "data-event-id": props.eventId, "aria-pressed": String(state.selectedEventId === props.eventId),
        "data-lifted": state.lifted === props.eventId ? "" : undefined,
        "data-editing": state.keyboardEdit?.original.id === props.eventId || state.dragPreview?.id === props.eventId ? "" : undefined,
        "data-status": state.options.eventStatuses?.[props.eventId]?.status,
        "data-pending-delete": state.overlay?.kind === "remove"
          && removalTargets(state.events, state.overlay.event, state.overlay.scope).some((event) => event.id === props.eventId) ? "" : undefined,
      }),
      press: ({ props, api }, event) => api.clickEvent(props.eventId, event),
      on: {
        keydown: (event, { props, api }) => {
          const key = (event as KeyboardEvent).key
          if ((key === "Delete" || key === "Backspace") && !event.defaultPrevented) api.deleteKey(props.eventId, event)
        },
        pointerdown: (event, { props, api, el }) => {
          if (el && props.cell) api.drag(event as PointerEvent, el, props.cell, props.eventId)
        },
      },
    }),
    "resize-start": slot<{ value: string; eventId: string; cell: ScheduleCell }>({
      props: { value: "string", eventId: "string", cell: "value" },
      attrs: () => ({ "aria-hidden": "true" }),
      on: { pointerdown: (event, { props, api, el }) => { if (el) api.drag(event as PointerEvent, el, props.cell, props.eventId, "start") } },
    }),
    "resize-end": slot<{ value: string; eventId: string; cell: ScheduleCell }>({
      props: { value: "string", eventId: "string", cell: "value" },
      attrs: () => ({ "aria-hidden": "true" }),
      on: { pointerdown: (event, { props, api, el }) => { if (el) api.drag(event as PointerEvent, el, props.cell, props.eventId, "end") } },
    }),
    more: slot<{ value: string; date: string; ids: readonly string[] }>({
      props: { value: "string", date: "string", ids: "list" },
      role: "button", focus: "native",
      attrs: (state, { props }) => {
        const more = state.view === "month" ? state.options.monthOverflow?.format(props.ids.length, props.date) : undefined
        return {
          type: "button", tabindex: "-1",
          "aria-label": more?.label ?? `Show ${props.ids.length} more events on ${props.date}`,
          "aria-haspopup": more ? undefined : "dialog",
        }
      },
      press: ({ props, api }) => api.activateMore(props.date, props.ids),
    }),
    now: slot<{ value: string; position: number }>({
      props: { value: "string", position: "number" },
      attrs: (_state, { props }) => ({ "aria-hidden": "true", style: css({ "--event-calendar-now-position": props.position }) }),
    }),
    preview: slot({ attrs: () => ({ "aria-hidden": "true", hidden: "" }) }),
    agenda: slot({}),
    "agenda-group": slot<{ value: string }>({ props: { value: "string" }, role: "region" }),
    "agenda-list": slot<{ value: string }>({ props: { value: "string" },}),
    "agenda-item": slot<{ value: string }>({ props: { value: "string" },}),
    details: slot({}),
    overflow: slot({}),
    editor: slot({}),
    empty: slot({}),
    status: slot({ role: "status" }),
  }),
  agent: {
    actions: ["setView", "setDate", "goTo", "next", "previous", "today", "createEvent", "moveEvent", "resizeEvent", "removeEvent", "selectEvent"],
    closed: false, reveals: false, items: (api) => api.visibleAgentItems(),
  },
})

export type EventCalendarState = CalendarState & { api: ReturnType<typeof eventCalendar>["api"] }

export { calendarModel, editorValues, editorInstants, readEditor } from "$lib/components/keyframery/core/event-calendar-model-core"
