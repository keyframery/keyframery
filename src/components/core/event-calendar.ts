import {
  announce, bindDrag, createChange, createGridFocus, createSelection, css, definePrimitive,
  dispatch, dragThreshold, pageLocale, prepareAnnouncements, type ChangeDetails, type GridCell,
} from "@ui-sdk/core"
import { addDays, daysBetween, firstDayOfWeek, formatDate, isISODate } from "@ui-sdk/core/date"
import {
  civilAt, dayStart, formatClock, isTimeZone, parseInstant, periodRange, resolveWall,
  stepDate, wallAt, type CivilRange, type View,
} from "@/components/core/event-calendar-date"
import {
  createEventIndex, eventsIntersect, normalizeEvent,
  type CalendarChoice, type CalendarEvent, type ChangeResult, type EventInput, type Mutation,
  type Timing, type Validate, type WorkingInterval,
} from "@/components/core/event-calendar-layout"

export type * from "@/components/core/event-calendar-layout"
export type { CivilRange, View } from "@/components/core/event-calendar-date"

export const calendarViews = ["month", "week", "day", "agenda", "year"] as const
export type CalendarChange = ChangeDetails & { mutation: Mutation }
export type RangeChange = { visibleRange: CivilRange; fetchRange: CivilRange; view: View; timeZone: string }
export type BackgroundRange = Timing & { id: string; label: string; color?: string; calendarId?: string }
export type EventStatus = { status: "pending" | "failed"; message?: string }

type LedgerOptions = {
  events?: readonly CalendarEvent[]
  defaultEvents?: readonly CalendarEvent[]
  onEventsChange?: (events: readonly CalendarEvent[], details: CalendarChange) => void
}

export type EventCalendarOptions = LedgerOptions & {
  view?: View
  defaultView?: View
  onViewChange?: (view: View, details: ChangeDetails) => void
  date?: string
  defaultDate?: string
  onDateChange?: (date: string, details: ChangeDetails) => void
  selectedEventId?: string | null
  defaultSelectedEventId?: string | null
  onSelectedEventIdChange?: (id: string | null, details: ChangeDetails) => void
  visibleCalendarIds?: readonly string[] | null
  defaultVisibleCalendarIds?: readonly string[] | null
  onVisibleCalendarIdsChange?: (ids: readonly string[] | null, details: ChangeDetails) => void
  label?: string
  timeZone?: string
  locale?: string
  hourCycle?: "locale" | "h12" | "h23"
  weekStartsOn?: number
  availableViews?: readonly View[]
  calendars?: readonly CalendarChoice[]
  categories?: readonly CalendarChoice[]
  workingHours?: readonly WorkingInterval[]
  backgroundRanges?: readonly BackgroundRange[]
  minDate?: string
  maxDate?: string
  initialScrollTime?: string
  snapMinutes?: number
  defaultDurationMinutes?: number
  agendaDays?: number
  eventLimit?: number
  timeEventLimit?: number
  showNow?: boolean
  showWeekends?: boolean
  showWeekNumbers?: boolean
  fixedWeeks?: boolean
  allowOverlap?: boolean
  editable?: boolean
  density?: "comfortable" | "compact"
  presentation?: "auto" | "popover" | "dialog" | "panel"
  busy?: boolean
  initialNow?: string
  eventStatuses?: Readonly<Record<string, EventStatus>>
  validate?: Validate
  canEditEvent?: (kind: Mutation["kind"], event?: CalendarEvent) => boolean
  getEventId?: () => string
  eventFilter?: (event: CalendarEvent) => boolean
  onVisibleRangeChange?: (range: RangeChange, details: ChangeDetails) => void
  onEventActivate?: (event: CalendarEvent, details: ChangeDetails) => void
  onEditSeriesRequest?: (event: CalendarEvent, details: ChangeDetails) => void
  agentEventLabel?: (event: CalendarEvent) => string | null
}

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

export function clampDate(date: string, { minDate, maxDate }: EventCalendarOptions) {
  if (minDate && isISODate(minDate) && date < minDate) return minDate
  if (maxDate && isISODate(maxDate) && date > maxDate) return maxDate
  return date
}

export function calendarSettings(options: EventCalendarOptions, inheritedLocale: string) {
  const snap = options.snapMinutes
  const snapMinutes = snap && snap > 0 && 60 % snap === 0 && Number.isInteger(snap) ? snap : 15
  const locale = options.locale ?? inheritedLocale
  const weekStartsOn = options.weekStartsOn
  return {
    timeZone: options.timeZone ?? "UTC",
    locale,
    weekStartsOn: weekStartsOn !== undefined && Number.isInteger(weekStartsOn) && weekStartsOn >= 0 && weekStartsOn <= 6
      ? weekStartsOn : firstDayOfWeek(locale),
    snapMinutes,
    agendaDays: positiveInt(options.agendaDays, 7),
    duration: Math.max(snapMinutes, positiveInt(options.defaultDurationMinutes, 30)),
  }
}

function positiveInt(value: number | undefined, fallback: number) {
  return value !== undefined && Number.isFinite(value) && value >= 1 ? Math.floor(value) : fallback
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

export function applyMutation(events: readonly CalendarEvent[], mutation: Mutation): readonly CalendarEvent[] {
  if (mutation.kind === "create") return [...events, mutation.after]
  if (mutation.kind === "remove") return events.filter((event) => event.id !== mutation.id)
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
  | { kind: "remove"; event: CalendarEvent }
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
  overlay: Overlay | null
  error: string
  direction: "forward" | "backward" | "view" | "none"
  sequence: number
  selectedKeys: string[]
  keyboardDraft: { anchor: ScheduleCell; target: ScheduleCell } | null
  keyboardEdit: { original: CalendarEvent; candidate: CalendarEvent; mode: EditMode } | null
}

export function isDateAvailable(date: string, options: EventCalendarOptions) {
  return Boolean(date) && clampDate(date, options) === date
}

export function dateList(range: CivilRange) {
  return range.start ? Array.from({ length: Math.max(0, daysBetween(range.start, range.end)) }, (_, i) => addDays(range.start, i)) : []
}

export function displayDates(state: CalendarState, range = state.visibleRange) {
  const days = dateList(range)
  if (state.options.showWeekends !== false || !["month", "week", "year"].includes(state.view)) return days
  if (state.compact && state.view === "week" && range === state.visibleRange) return days
  const locale = state.options.locale ?? state.inheritedLocale
  const info = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { weekend: number[] }; weekInfo?: { weekend: number[] } }
  const weekend = info.getWeekInfo?.().weekend ?? info.weekInfo?.weekend ?? [6, 7]
  return days.filter((date) => !weekend.includes(new Date(date + "T00:00:00Z").getUTCDay() || 7))
}

export function entryLabel(event: CalendarEvent, zone: string, locale: string, hourCycle?: EventCalendarOptions["hourCycle"]) {
  if (event.allDay) return `${formatDate(event.start, locale, { dateStyle: "full" })} · All day · ${event.title}`
  const start = parseInstant(event.start)
  const end = parseInstant(event.end)
  const date = civilAt(start, zone)
  const endDate = civilAt(end, zone)
  const endLabel = endDate === date ? "" : formatDate(endDate, locale, { dateStyle: "medium" }) + ", "
  return `${formatDate(date, locale, { dateStyle: "full" })}, ${formatClock(start, zone, locale, hourCycle, true)}–${endLabel}${formatClock(end, zone, locale, hourCycle, true)} · ${event.title}`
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

function initialState(options: EventCalendarOptions): CalendarState {
  const view = initialView(options)
  const seed = options.date ?? options.defaultDate
  const date = seed && isISODate(seed) ? clampDate(seed, options) : ""
  const inheritedLocale = "en-US"
  return {
    ...rangeOf(date, view, false, options, inheritedLocale), options, date, inheritedLocale,
    selectedEventId: options.selectedEventId ?? options.defaultSelectedEventId ?? null,
    visibleCalendarIds: options.visibleCalendarIds === undefined ? options.defaultVisibleCalendarIds ?? null : options.visibleCalendarIds,
    compact: false, now: options.initialNow ? parseInstant(options.initialNow) : NaN,
    events: options.events ?? options.defaultEvents ?? emptyEvents,
    active: null, selectedKeys: [], overlay: null, error: "", direction: "none", sequence: 0,
    keyboardDraft: null, keyboardEdit: null,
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
    snapMinutes: "number", defaultDurationMinutes: "number", agendaDays: "number", eventLimit: "number", timeEventLimit: "number",
    showNow: "boolean", showWeekends: "boolean", showWeekNumbers: "boolean", fixedWeeks: "boolean",
    allowOverlap: "boolean", editable: "boolean", density: "string", presentation: "string", busy: "boolean",
    initialNow: "string", eventStatuses: "value", validate: "callback", canEditEvent: "callback",
    getEventId: "callback", eventFilter: "callback", onVisibleRangeChange: "callback",
    onEventActivate: "callback", onEditSeriesRequest: "callback", agentEventLabel: "callback",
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
    let eventIndex: ReturnType<typeof createEventIndex> | undefined
    let indexedEvents: readonly CalendarEvent[] | undefined
    let indexedZone = ""
    const coordinates = new Map<string, ScheduleCell>()
    const cellKey = ({ row, col }: GridCell) => `${row}:${col}`
    let dimension = { rows: 1, cols: 1 }
    let actionCell: HTMLElement | undefined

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
      store.set({ overlay, error: "" })
      if (!overlay && restoreTo) {
        const target = restoreTo
        restoreTo = null
        queueMicrotask(() => {
          const fallback = root?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"],[data-slot="event-calendar-date-trigger"]')
          if (!root?.contains(root.ownerDocument.activeElement)) (target.isConnected ? target : fallback)?.focus({ preventScroll: true })
        })
      }
    }
    function syncRange() {
      const state = store.get()
      const next = rangeOf(state.date, state.view, state.compact, state.options, state.inheritedLocale)
      const changed = previousDate !== state.date || previousView !== state.view
      const direction = previousView !== state.view ? "view" : previousDate < state.date ? "forward" : "backward"
      previousDate = state.date
      previousView = state.view
      if (changed || next.timeZone !== state.timeZone || !sameRange(next.visibleRange, state.visibleRange) || !sameRange(next.fetchRange, state.fetchRange)) {
        store.set({
          visibleRange: next.visibleRange, fetchRange: next.fetchRange, timeZone: next.timeZone,
          ...(changed ? { direction, sequence: state.sequence + 1, active: null, keyboardDraft: null } : {}),
        })
      }
      if (root && next.visibleRange.start && (!lastRange || lastRange.view !== next.view || lastRange.timeZone !== next.timeZone
        || !sameRange(lastRange.visibleRange, next.visibleRange) || !sameRange(lastRange.fetchRange, next.fetchRange))) {
        lastRange = next
        dispatch(context, "onVisibleRangeChange", next, pendingInput)
      }
    }

    function index() {
      const { events, timeZone } = store.get()
      if (!eventIndex || indexedEvents !== events || indexedZone !== timeZone) {
        indexedEvents = events
        indexedZone = timeZone
        eventIndex = createEventIndex(events, timeZone)
      }
      return eventIndex
    }
    function visibleEvents(range = store.get().visibleRange) {
      const state = store.get()
      if (!range.start || !isTimeZone(state.timeZone)) return []
      return index().query(range).filter((event) =>
        (state.visibleCalendarIds === null || state.visibleCalendarIds.includes(event.calendarId ?? "")) &&
        state.options.eventFilter?.(event) !== false)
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
        selection.choose(id, input)
        if (store.get().selectedEventId !== id && context.options().selectedEventId === undefined) return reject("Selection was declined.")
      }
      if (dispatch(context, "onEventActivate", event, input)) return reject("Opening this event was declined.")
      setOverlay({ kind: "details", id })
      return accepted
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
      return isTimeZone(timeZone) ? setDate(civilAt(context.options().initialNow ? now : Date.now(), timeZone), input)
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
      store.set({ events: privateLedger.get().events, error: "" })
      say(mutation.kind === "remove" ? "Event removed from the schedule." : "Schedule change requested.")
      return accepted
    }
    function create(draft: EventInput, input: Input) {
      if (!draft || typeof draft !== "object") return report("Provide the event’s title and times.")
      const id = context.options().getEventId?.() ?? globalThis.crypto.randomUUID()
      const after = normalizeEvent({ ...draft, id })
      return after ? commit({ kind: "create", id, after }, input) : report("Enter a title and a valid start and end.")
    }
    function update(before: CalendarEvent, after: CalendarEvent | null, kind: "update" | "move" | "resize", input: Input) {
      if (!after) return report("Choose a valid start and end for the event.")
      return commit({ kind, id: before.id, before, after }, input)
    }
    function requestRemove(event: CalendarEvent, input: Input) {
      const result = validateMutation({ kind: "remove", id: event.id, before: event }, store.get().events, context.options(), "preview")
      if (result.accepted) setOverlay({ kind: "remove", event })
      return result
    }
    function confirmRemove(input: Input) {
      const { overlay } = store.get()
      if (overlay?.kind !== "remove") return reject("Open an event removal request first.")
      const before = find(overlay.event.id)
      if (before !== overlay.event) return report("This event changed. Reopen it before removing it.")
      const result = commit({ kind: "remove", id: before.id, before }, input)
      if (result.accepted) {
        if (store.get().selectedEventId === before.id) change("selectedEventId", null, input)
        setOverlay(null)
      }
      return result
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
        if (changed) store.set({ selectedKeys: keys })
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
        else if (items.length === 1) select(items[0], { reason: "event-press", event })
        else if (items.length > 1) showOverflow(cell.date, items)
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
      const focus = root?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
      focus?.focus()
      say(`${mode === "move" ? "Move" : "Resize"} ${event.title}. Use arrows and press Enter to apply.`)
    }
    function keydown(event: KeyboardEvent) {
      const state = store.get()
      const draft = state.keyboardEdit
      if (!draft || event.defaultPrevented) return
      if (event.key === "Escape" || event.key === "Tab") {
        store.set({ keyboardEdit: null })
        say("Schedule change cancelled.")
        if (event.key === "Escape") event.preventDefault()
        return
      }
      const { mode, original, candidate } = draft
      const kind = mode === "move" ? "move" : "resize"
      if (event.key === "Enter") {
        const reason = mode === "move" ? "keyboard-move" : `keyboard-resize-${mode}`
        const result = update(original, candidate, kind, { reason, event })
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
          store.set({ keyboardEdit: { ...draft, candidate: after }, error: "" })
          say(entryLabel(after, state.timeZone, state.options.locale ?? state.inheritedLocale, state.options.hourCycle))
        } else report(preview.message)
      } else report("Choose a valid start and end for the event.")
      event.preventDefault()
    }

    function drag(event: PointerEvent, element: HTMLElement, origin: ScheduleCell, id?: string, mode: EditMode = "move") {
      if (event.button !== 0 || origin.unavailable || context.options().editable === false) return
      const state = store.get()
      const before = id ? find(id) : undefined
      const kind = !before ? "create" : mode === "move" ? "move" : "resize"
      if (state.options.canEditEvent?.(kind, before) === false) return
      if (event.pointerType === "touch" && !element.matches('[data-slot*="resize"],[data-event-drag-handle]')) return
      const { snapMinutes, duration } = calendarSettings(state.options, state.inheritedLocale)
      let target: ScheduleCell | undefined
      let proposed: CalendarEvent | null = null
      let started = false
      let invalid = ""
      const canvas = root?.querySelector<HTMLElement>('[data-slot="event-calendar-preview"]')
      function clear() {
        if (canvas) canvas.hidden = true
        delete element.dataset.dragging
      }
      stopDrag?.()
      stopDrag = bindDrag(element, event, {
        threshold: dragThreshold, cancelOnEscape: true,
        onStart: () => { started = true; element.dataset.dragging = "" },
        onMove: ({ x, y }) => {
          const cell = element.ownerDocument.elementFromPoint(x, y)?.closest<HTMLElement>('[data-calendar-coordinate]')
          const key = cell?.dataset.calendarCoordinate
          target = key && root?.contains(cell ?? null) ? coordinates.get(key) : undefined
          const viewport = root?.querySelector<HTMLElement>('[data-slot="event-calendar-viewport"]')
          const bounds = viewport?.getBoundingClientRect()
          if (viewport && bounds && y >= bounds.top && y <= bounds.bottom) {
            if (y > bounds.bottom - 26) viewport.scrollTop += 14
            if (y < bounds.top + 26) viewport.scrollTop -= 14
          }
          invalid = ""
          proposed = null
          if (!target || target.unavailable) { clear(); return }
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
          }
          if (canvas && cell) {
            const rect = cell.getBoundingClientRect()
            canvas.hidden = false
            canvas.dataset.invalid = invalid ? "true" : "false"
            canvas.style.setProperty("--event-calendar-preview-x", `${rect.left}px`)
            canvas.style.setProperty("--event-calendar-preview-y", `${rect.top}px`)
            canvas.style.setProperty("--event-calendar-preview-width", `${rect.width}px`)
            canvas.style.setProperty("--event-calendar-preview-height", `${Math.max(12, rect.height)}px`)
          }
        },
        onEnd: (end, canceled) => {
          clear()
          stopDrag = undefined
          if (!started) return
          suppressClick = true
          setTimeout(() => { suppressClick = false }, 0)
          if (canceled || !target || target.unavailable) return
          if (invalid) { report(invalid); return }
          if (before && find(before.id) === before) update(before, proposed, mode === "move" ? "move" : "resize",
            { reason: mode === "move" ? "drag-move" : `drag-resize-${mode}`, event: end })
          if (!before) newEvent(origin, target)
        },
      })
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
      return () => { root = undefined; clearInterval(clock); observer?.disconnect(); stopDrag?.() }
    }

    const unlisten = store.subscribe(syncRange)
    context.onDestroy(unlisten)

    return {
      bindRoot, bindCell, grid, cellActions, keydown, drag,
      gridSize: (rows: number, cols: number) => { dimension = { rows, cols } },
      setView, setDate, goTo: setDate, next: () => step(1), previous: () => step(-1), today, step, drill,
      selectEvent: (id: string) => agentFind(id) ? select(id, imperative) : reject("Navigate to the event’s date first."),
      createEvent: (draft: EventInput) => {
        // Agent draft fields are deliberately restricted to the public scheduling data.
        if (!draft || typeof draft.title !== "string") return reject("Provide an event title.")
        const { title, start, end, calendarId, categoryId } = draft
        const publicFields = { title, start, end, calendarId, categoryId }
        if (draft.allDay === true) return create({ ...publicFields, allDay: true }, imperative)
        if (draft.allDay === false) return create({ ...publicFields, allDay: false, timeZone: draft.timeZone }, imperative)
        return reject("Specify whether the event is all day.")
      },
      moveEvent: (id: string, start: string, end?: string) => {
        const before = agentFind(id)
        return before ? update(before, moveTiming(before, start, end), "move", imperative) : reject("Navigate to the event’s date first.")
      },
      resizeEvent: (id: string, edges: { start?: string; end?: string }) => {
        const before = agentFind(id)
        if (!before) return reject("Navigate to the event’s date first.")
        if (!edges || (edges.start === undefined && edges.end === undefined)) return reject("Provide a start or end.")
        return update(before, normalizeEvent({ ...before, start: edges.start ?? before.start, end: edges.end ?? before.end }), "resize", imperative)
      },
      removeEvent: (id: string) => {
        const event = agentFind(id)
        return event ? requestRemove(event, imperative) : reject("Navigate to the event’s date first.")
      },
      visibleAgentItems, visibleEvents,
      setOverlay, select, requestRemove, confirmRemove, edit, editOnGrid, save, showOverflow, newEvent, toggleCalendar, report,
      editSeries: (event: CalendarEvent, input: Input) => dispatch(context, "onEditSeriesRequest", event, input),
      clickCell: (cell: ScheduleCell, event: Event) => {
        if (suppressClick || cell.unavailable) return
        grid.focus(cell, { reason: "item-press", event })
        newEvent(cell)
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
    dateTrigger: slot({
      role: "button", focus: "native",
      attrs: () => ({ type: "button", "aria-label": "Go to date", "aria-haspopup": "dialog" }),
      press: ({ api }) => api.setOverlay({ kind: "date" }),
    }),
    viewTrigger: slot({}),
    filtersTrigger: slot({
      role: "button", focus: "native", attrs: () => ({ type: "button", "aria-haspopup": "dialog" }),
      press: ({ api }) => api.setOverlay({ kind: "filters" }),
    }),
    create: slot({
      role: "button", focus: "native", attrs: () => ({ type: "button" }),
      present: (state) => state.options.editable !== false,
      press: ({ api }) => api.newEvent(),
    }),
    viewport: slot({ attrs: (state) => ({ "aria-busy": state.options.busy ? "true" : undefined }) }),
    dayStrip: slot({}),
    dayButton: slot<{ value: string }>({ props: { value: "string" },
      role: "button", focus: "native",
      attrs: (state, { props }) => ({
        type: "button", "aria-pressed": String(state.date === props.value), "data-date": props.value,
        "aria-current": Number.isFinite(state.now) && isTimeZone(state.timeZone) && civilAt(state.now, state.timeZone) === props.value ? "date" : undefined,
        "aria-disabled": isDateAvailable(props.value, state.options) ? undefined : "true",
      }),
      press: ({ props, api, store }, event) => {
        const state = store.get()
        if (!isDateAvailable(props.value, state.options)) return
        const input = { reason: "date-select", event }
        if (state.view === "week") api.setDate(props.value, input)
        else api.drill(props.value, input)
      },
    }),
    timeRail: slot({ attrs: () => ({ "aria-hidden": "true" }) }),
    grid: slot<{ value: string; rows: number; cols: number }>({
      props: { value: "string", rows: "number", cols: "number" }, role: "grid", keys: { none: "The calendar cells handle grid navigation." },
      attrs: (_state, { props }) => ({ "aria-rowcount": String(props.rows + 1), "aria-colcount": String(props.cols) }),
      bind: (_el, part) => part.api.gridSize(part.props.rows, part.props.cols),
    }),
    row: slot<{ value: string }>({ props: { value: "string" }, role: "row" }),
    columnHeader: slot<{ value: string }>({ props: { value: "string" }, role: "columnheader" }),
    cell: slot<ScheduleCell>({
      props: { value: "string", row: "number", col: "number", date: "string", instant: "number", unavailable: "boolean" },
      role: "gridcell", focus: "roving",
      attrs: (state, { props, api }) => ({
        tabindex: String(props.unavailable ? -1 : api.grid.tabIndex(state, props)),
        "data-calendar-coordinate": `${props.row}:${props.col}`,
        "data-date": props.date, "aria-disabled": props.unavailable ? "true" : undefined,
        "aria-selected": state.keyboardDraft ?
          String(props.date >= [state.keyboardDraft.anchor.date, state.keyboardDraft.target.date].sort()[0]
            && props.date <= [state.keyboardDraft.anchor.date, state.keyboardDraft.target.date].sort()[1]) : undefined,
      }),
      bind: (el, part) => part.api.bindCell(el, part.props),
      on: {
        keydown: (event, { props, api, el }) => { if (el) api.cellActions(el, props, event as KeyboardEvent) },
        pointerdown: (event, { props, api, el }) => { if (el && event.target === el) api.drag(event as PointerEvent, el, props) },
        click: (event, { props, api, el }) => { if (event.target === el) api.clickCell(props, event) },
      },
    }),
    dateButton: slot<{ value: string }>({ props: { value: "string" },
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
        "data-status": state.options.eventStatuses?.[props.eventId]?.status,
      }),
      press: ({ props, api }, event) => api.clickEvent(props.eventId, event),
      on: {
        pointerdown: (event, { props, api, el }) => {
          if (el && props.cell) api.drag(event as PointerEvent, el, props.cell, props.eventId)
        },
      },
    }),
    resizeStart: slot<{ value: string; eventId: string; cell: ScheduleCell }>({
      props: { value: "string", eventId: "string", cell: "value" },
      attrs: () => ({ "aria-hidden": "true" }),
      on: { pointerdown: (event, { props, api, el }) => { if (el) api.drag(event as PointerEvent, el, props.cell, props.eventId, "start") } },
    }),
    resizeEnd: slot<{ value: string; eventId: string; cell: ScheduleCell }>({
      props: { value: "string", eventId: "string", cell: "value" },
      attrs: () => ({ "aria-hidden": "true" }),
      on: { pointerdown: (event, { props, api, el }) => { if (el) api.drag(event as PointerEvent, el, props.cell, props.eventId, "end") } },
    }),
    more: slot<{ value: string; date: string; ids: readonly string[] }>({
      props: { value: "string", date: "string", ids: "list" },
      role: "button", focus: "native",
      attrs: (_state, { props }) => ({ type: "button", tabindex: "-1", "aria-label": `Show ${props.ids.length} more events on ${props.date}`, "aria-haspopup": "dialog" }),
      press: ({ props, api }) => api.showOverflow(props.date, props.ids),
    }),
    now: slot<{ value: string; position: number }>({
      props: { value: "string", position: "number" },
      attrs: (_state, { props }) => ({ "aria-hidden": "true", style: css({ "--event-calendar-now-position": props.position }) }),
    }),
    preview: slot({ attrs: () => ({ "aria-hidden": "true", hidden: "" }) }),
    agenda: slot({}),
    agendaGroup: slot<{ value: string }>({ props: { value: "string" }, role: "region" }),
    agendaList: slot<{ value: string }>({ props: { value: "string" },}),
    agendaItem: slot<{ value: string }>({ props: { value: "string" },}),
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
