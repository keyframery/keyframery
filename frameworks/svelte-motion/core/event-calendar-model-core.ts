import { addDays, daysBetween, formatDate, formatDateRange, isISODate } from "@ui-sdk/core/date"

import {
  calendarSettings, describeChange, displayDates, entryLabel, isDateAvailable,
  type ChangeMode, type ChangeReadout, type EventCalendarOptions, type RangeChange,
} from "$lib/components/keyframery/core/event-calendar-settings-core"
import {
  axisPosition, civilAt, dayStart, formatClock, formatHour, formatRange, isTimeZone, parseClock, parseInstant, periodRange,
  resolveWall, timeAxis, wallAt, zoneLabel,
} from "$lib/components/keyframery/core/event-calendar-date-core"
import { eventCivilRange, layoutSpans, layoutTimed, normalizeEvent, visibleEventsInRange, type CalendarEvent, type EventInput } from "$lib/components/keyframery/core/event-calendar-layout-core"

type ScheduleCell = { value: string; row: number; col: number; date: string; instant?: number; unavailable?: boolean }
type ModelState = RangeChange & {
  options: EventCalendarOptions
  date: string
  compact: boolean
  inheritedLocale: string
  now: number
  events: readonly CalendarEvent[]
  visibleCalendarIds: readonly string[] | null
  overlay: { kind: "details"; id: string } | { kind: "overflow"; date: string; ids: readonly string[] }
    | { kind: "remove"; event: CalendarEvent; from: "details" | "event" } | { kind: "editor" | "date" | "filters" } | null
  dragPreview?: DragPreview | null
  keyboardEdit?: { original: CalendarEvent; candidate: CalendarEvent; mode: "move" | "start" | "end" } | null
}

/** A change in progress: a pointer drag (once per snap) or a keyboard move or resize. */
export type DragPreview = { id: string | null; mode: ChangeMode; before: CalendarEvent | null; after: CalendarEvent; message: string }
/** Where the landing ghost sits inside a cell, in grid steps like a card. */
export type GhostPlace = { top: number; height: number; first: boolean }
export type Ghost = DragPreview & { readout: ChangeReadout; keyboard: boolean }

export type CalendarCard = {
  key: string
  event: CalendarEvent
  name: string
  time: string
  /** "9:30 – 10:30 AM", or "All day". */
  range: string
  color?: string
  top?: number
  height?: number
  lane?: number
  width?: number
  offset?: number
  span?: number
  depth?: number
  continuesBefore?: boolean
  continuesAfter?: boolean
}
export type CalendarCell = ScheduleCell & {
  label: string
  text?: string
  cards: CalendarCard[]
  ids: string[]
  more: string[]
  outside?: boolean
  offHours?: boolean
  background?: string
  now?: number
  nowLabel?: string
  ghost?: GhostPlace
  ghostCover?: boolean
  today?: boolean
}
type Row = { key: string; cells: CalendarCell[]; label?: string; hour?: boolean; weekNumber?: number; hourText?: { hour: string; period: string } }
type Day = { date: string; label: string; weekday: string; number: string; today?: boolean; weekend?: boolean }
type Group = { day: Day; cards: CalendarCard[] }

const dateFormat = new Map<string, Intl.DateTimeFormat>()
const numberFormat = new Map<string, Intl.NumberFormat>()

function dayOf(date: string, locale: string): Day {
  let formatter = dateFormat.get(locale)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" })
    dateFormat.set(locale, formatter)
  }
  let numbers = numberFormat.get(locale)
  if (!numbers) {
    numbers = new Intl.NumberFormat(locale)
    numberFormat.set(locale, numbers)
  }
  return {
    date, label: formatDate(date, locale, { dateStyle: "full" }), weekday: formatter.format(new Date(date + "T00:00:00Z")),
    number: numbers.format(Number(date.slice(-2))),
  }
}

function captionParts(state: ModelState, locale: string): { main: string; year: string } {
  const { date, view, fetchRange } = state
  if (!date) return { main: "Schedule", year: "" }
  const year = date.slice(0, 4)
  const yearText = formatDate(date, locale, { year: "numeric" })
  if (view === "year") return { main: yearText, year: "" }
  if (view === "month") return { main: formatDate(date, locale, { month: "long" }), year: yearText }
  if (view === "day") return { main: formatDate(date, locale, { weekday: "long", month: "long", day: "numeric" }), year: yearText }
  const last = addDays(fetchRange.end, -1)
  if (fetchRange.start.slice(0, 4) !== last.slice(0, 4) || last.slice(0, 4) !== year) {
    return { main: formatDateRange(fetchRange.start, last, locale, { month: "short", day: "numeric", year: "numeric" }), year: "" }
  }
  return { main: formatDateRange(fetchRange.start, last, locale, { month: "short", day: "numeric" }), year: yearText }
}

function caption(state: ModelState, locale: string) {
  const { date, view, fetchRange } = state
  if (!date) return "Schedule"
  if (view === "year") return formatDate(date, locale, { year: "numeric" })
  if (view === "month") return formatDate(date, locale, { month: "long", year: "numeric" })
  if (view === "day") return formatDate(date, locale, { dateStyle: "full" })
  return formatDateRange(fetchRange.start, addDays(fetchRange.end, -1), locale, { month: "long", day: "numeric", year: "numeric" })
}

export function calendarModel(state: ModelState) {
  const { locale, snapMinutes, weekStartsOn } = calendarSettings(state.options, state.inheritedLocale)
  const { options, timeZone: zone, view } = state
  const heading = caption(state, locale)
  const headingParts = captionParts(state, locale)
  const invalidZone = !isTimeZone(zone)
  const ready = Boolean(state.date && !invalidZone)
  const timed = view === "week" || view === "day"
  const dates = ready ? displayDates(state) : []
  const source = ready ? visibleEventsInRange(state.events, state.visibleRange, zone, state.visibleCalendarIds, options.eventFilter) : []
  const todayDate = ready && Number.isFinite(state.now) ? civilAt(state.now, zone) : ""
  const weekendDays = (() => {
    const info = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { weekend: number[] }; weekInfo?: { weekend: number[] } }
    return info.getWeekInfo?.().weekend ?? info.weekInfo?.weekend ?? [6, 7]
  })()
  const mark = (day: Day): Day => ({ ...day, today: day.date === todayDate, weekend: weekendDays.includes(new Date(day.date + "T00:00:00Z").getUTCDay() || 7) })
  const dayMap = new Map(dates.map((date) => [date, mark(dayOf(date, locale))]))
  /* The phone week's day strip: today and the weekend marked like the full week's headers. */
  const strip = ready && state.compact && view === "week" ? displayDates(state, state.fetchRange).map((date) => mark(dayOf(date, locale))) : []
  const inventory = new Map<string, CalendarEvent[]>()
  const colors = new Map(options.categories?.map((category) => [category.id, category.color]))
  for (const event of source) {
    const range = eventCivilRange(event, zone)
    for (const date of dates) {
      if (date < range.start || date >= range.end) continue
      const day = inventory.get(date)
      if (day) day.push(event)
      else inventory.set(date, [event])
    }
  }
  for (const list of inventory.values()) list.sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id))
  const cardCache = new Map<string, Omit<CalendarCard, "key">>()
  function card(event: CalendarEvent, key: string): CalendarCard {
    let item = cardCache.get(event.id)
    if (!item) {
      item = {
        event, name: entryLabel(event, zone, locale, options.hourCycle),
        time: event.allDay ? "All day" : formatClock(parseInstant(event.start), zone, locale, options.hourCycle),
        range: event.allDay ? "All day" : formatRange(parseInstant(event.start), parseInstant(event.end), zone, locale, options.hourCycle),
        color: colors.get(event.categoryId ?? ""),
      }
      cardCache.set(event.id, item)
    }
    return { ...item, key }
  }
  function cell(date: string, row: number, col: number, key: string, instant?: number): CalendarCell {
    return {
      value: `${key}/${date}`, row, col, date, instant, label: dayMap.get(date)?.label ?? date,
      unavailable: !isDateAvailable(date, options), cards: [], ids: [], more: [], today: date === todayDate,
    }
  }
  const selectedDay = dayMap.get(state.date)
  const agenda: Group[] = (view === "agenda" || (state.compact && view === "month"))
    ? (view === "agenda" ? dates : [state.date]).flatMap((date) => {
      const day = dayMap.get(date)
      return day ? [{ day, cards: (inventory.get(date) ?? []).map((event) => card(event, `agenda/${date}/${event.id}`)) }] : []
    }) : []

  const change: DragPreview | null = state.dragPreview ?? (state.keyboardEdit ? {
    id: state.keyboardEdit.original.id, mode: state.keyboardEdit.mode, before: state.keyboardEdit.original,
    after: state.keyboardEdit.candidate, message: "",
  } : null)
  const ghost: Ghost | null = change && ready ? {
    ...change, keyboard: !state.dragPreview,
    readout: describeChange(change.before, change.after, change.mode, zone, locale, options.hourCycle),
  } : null
  const ghostDays = ghost ? eventCivilRange(ghost.after, zone) : undefined
  let ghostAnchor = ""
  function cover(item: CalendarCell) {
    if (!ghostDays || item.date < ghostDays.start || item.date >= ghostDays.end) return
    item.ghostCover = true
    if (!ghostAnchor) ghostAnchor = item.value
  }

  const rows: Row[] = []
  const groups: { month: string; label: string; days: { day: Day; count: number; dots: string[] }[]; columns: number }[] = []
  if (view === "year" && ready) {
    for (let month = 1; month <= 12; month++) {
      const anchor = `${state.date.slice(0, 4)}-${String(month).padStart(2, "0")}-01`
      const interval = periodRange(anchor, "month", weekStartsOn, 7, options.fixedWeeks ?? true)
      const monthDays = displayDates(state, interval)
      const columns = monthDays.length / (daysBetween(interval.start, interval.end) / 7)
      groups.push({
        month: anchor, label: formatDate(anchor, locale, { month: "long" }), columns,
        days: monthDays.map((date) => ({
          day: dayMap.get(date) ?? mark(dayOf(date, locale)),
          count: date.slice(0, 7) === anchor.slice(0, 7) ? inventory.get(date)?.length ?? 0 : 0,
          // Up to three dots, one per event, in its category colour ("" falls back to the ink).
          dots: date.slice(0, 7) === anchor.slice(0, 7) ? (inventory.get(date) ?? []).slice(0, 3).map((event) => colors.get(event.categoryId ?? "") ?? "") : [],
        })),
      })
    }
  }
  if (view === "month" && ready) {
    for (let date = state.fetchRange.start, row = 0; date < state.fetchRange.end; date = addDays(date, 7), row++) {
      const week = displayDates(state, { start: date, end: addDays(date, 7) })
      const layout = layoutSpans(source, week, zone, options.monthEventLimit ?? options.eventLimit ?? 3)
      const cells = week.map((day, col) => {
        const item = cell(day, row, col, "month")
        item.outside = day.slice(0, 7) !== state.date.slice(0, 7)
        item.text = dayMap.get(day)?.number
        item.ids = (inventory.get(day) ?? []).map((event) => event.id)
        item.more = (layout.hidden.get(day) ?? []).map((event) => event.id)
        cover(item)
        return item
      })
      for (const item of layout.segments) {
        cells[item.start]?.cards.push({
          ...card(item.event, item.key), lane: item.lane, span: item.end - item.start,
          continuesBefore: item.continuesBefore, continuesAfter: item.continuesAfter,
        })
      }
      const thursday = addDays(date, (4 + 7 - new Date(date + "T00:00:00Z").getUTCDay()) % 7)
      const first = `${thursday.slice(0, 4)}-01-01`
      rows.push({ key: date, cells, weekNumber: options.showWeekNumbers ? Math.floor(daysBetween(first, thursday) / 7) + 1 : undefined })
    }
  }

  let laneCount = 0
  let scrollRow = 0
  if (timed && dates.length) {
    const shelf = layoutSpans(source.filter((event) => event.allDay), dates, zone, options.eventLimit ?? 3)
    const allDay = dates.map((date, col) => {
      const item = cell(date, 0, col, "all-day")
      item.label += " · All day"
      item.ids = (inventory.get(date) ?? []).filter((event) => event.allDay).map((event) => event.id)
      item.more = (shelf.hidden.get(date) ?? []).map((event) => event.id)
      return item
    })
    for (const span of shelf.segments) {
      allDay[span.start]?.cards.push({
        ...card(span.event, span.key), lane: span.lane, span: span.end - span.start,
        continuesBefore: span.continuesBefore, continuesAfter: span.continuesAfter,
      })
    }
    if (ghost?.after.allDay) for (const item of allDay) cover(item)
    laneCount = shelf.lanes + Number(allDay.some((day) => day.more.length > 0))
    rows.push({ key: "all-day", cells: allDay, label: "All day" })

    const axis = timeAxis(dates, snapMinutes, zone)
    const repeatedMinutes = new Set(axis.filter((row) => row.repeat > 0).map((row) => row.minute))
    const working = options.workingHours ?? []
    const background = (options.backgroundRanges ?? []).flatMap((range) => {
      if (state.visibleCalendarIds !== null && range.calendarId && !state.visibleCalendarIds.includes(range.calendarId)) return []
      const normalized = normalizeEvent({ ...range, title: range.label })
      return normalized ? [normalized] : []
    })
    const configuredStart = parseClock(options.initialScrollTime ?? working[0]?.start ?? "08:00")
    scrollRow = Math.max(0, axis.findIndex((row) => row.minute >= configuredStart))
    for (const [index, row] of axis.entries()) {
      const firstTime = row.instants.find((time): time is number => time !== null)
      const hour = row.minute % 60 === 0 || row.repeat > 0 && axis[index - 1]?.repeat !== row.repeat
      const label = hour && firstTime !== undefined ? formatClock(firstTime, zone, locale, options.hourCycle, row.repeat > 0) : undefined
      const hourText = hour && firstTime !== undefined && row.repeat === 0 && row.minute % 60 === 0
        ? formatHour(firstTime, zone, locale, options.hourCycle) : undefined
      const cells = dates.map((date, col) => {
        const timestamp = row.instants[col] ?? null
        const item = cell(date, index + 1, col, `time/${row.minute}/${row.repeat}`, timestamp ?? undefined)
        item.unavailable ||= timestamp === null
        item.label += timestamp === null ? " · Unavailable" : " · " + formatClock(timestamp, zone, locale, options.hourCycle, repeatedMinutes.has(row.minute))
        const weekday = new Date(date + "T00:00:00Z").getUTCDay()
        item.offHours = working.length > 0 && !working.some((window) => {
          const start = parseClock(window.start)
          const end = parseClock(window.end)
          if (end > start) return window.weekday === weekday && row.minute >= start && row.minute < end
          return window.weekday === weekday && row.minute >= start || (window.weekday + 1) % 7 === weekday && row.minute < end
        })
        item.background = background.find((range) => range.allDay
          ? range.start <= date && range.end > date
          : timestamp !== null && parseInstant(range.start) < timestamp + snapMinutes * 60_000 && parseInstant(range.end) > timestamp)?.title
        return item
      })
      rows.push({ key: `${row.minute}:${row.repeat}`, cells, label, hour, hourText })
    }

    for (const [col, date] of dates.entries()) {
      const layout = layoutTimed(inventory.get(date) ?? [], date, zone, options.timeEventLimit ?? 4, Math.max(30, snapMinutes))
      const endOfDay = dayStart(addDays(date, 1), zone)
      for (const segment of layout.segments) {
        const position = axisPosition(axis, col, segment.start, snapMinutes)
        const bottom = segment.end >= endOfDay ? axis.length : axisPosition(axis, col, segment.end, snapMinutes)
        const owner = rows[1 + Math.floor(position)]?.cells[col]
        if (!owner) continue
        // The later event sits on top, offset a third of the column, so it keeps most of the width.
        const indent = segment.depth === undefined ? undefined : [0, 30, 48, 60][Math.min(segment.depth, 3)]
        owner.cards.push({
          ...card(segment.event, segment.key), top: position % 1, height: Math.max(0.55, bottom - position),
          offset: indent ?? segment.column / segment.columns * 100, width: indent === undefined ? segment.span / segment.columns * 100 : 100 - indent,
          depth: segment.depth,
        })
      }
      for (const overflow of layout.overflow) {
        const position = axisPosition(axis, col, overflow.start, snapMinutes)
        const owner = rows[1 + Math.floor(position)]?.cells[col]
        if (owner) owner.more.push(...overflow.events.map((event) => event.id))
      }
      if (ghost && !ghost.after.allDay) {
        const from = Math.max(parseInstant(ghost.after.start), dayStart(date, zone))
        const to = Math.min(parseInstant(ghost.after.end), endOfDay)
        if (from < to) {
          const position = axisPosition(axis, col, from, snapMinutes)
          const bottom = to >= endOfDay ? axis.length : axisPosition(axis, col, to, snapMinutes)
          const owner = rows[1 + Math.floor(position)]?.cells[col]
          if (owner) {
            owner.ghost = { top: position % 1, height: Math.max(0.55, bottom - position), first: !ghostAnchor }
            if (!ghostAnchor) ghostAnchor = owner.value
          }
        }
      }
      const intervals = (inventory.get(date) ?? []).filter((event) => !event.allDay).map((event) => ({
        id: event.id, start: parseInstant(event.start), end: parseInstant(event.end),
      }))
      for (const [index, row] of axis.entries()) {
        const time = row.instants[col]
        const owner = rows[index + 1]?.cells[col]
        if (time == null || !owner) continue
        owner.ids = intervals.filter((event) => event.start < time + snapMinutes * 60_000 && event.end > time).map((event) => event.id)
      }
      if (options.showNow !== false && Number.isFinite(state.now) && civilAt(state.now, zone) === date) {
        const position = axisPosition(axis, col, state.now, snapMinutes)
        const owner = rows[1 + Math.floor(position)]?.cells[col]
        if (owner) {
          owner.now = position % 1
          owner.nowLabel = formatClock(state.now, zone, locale, options.hourCycle)
        }
      }
    }
  }

  const overlay = state.overlay
  /* The details stay open under a removal asked for from them, so its confirmation can point at their menu. */
  const detailsId = overlay?.kind === "details" ? overlay.id : overlay?.kind === "remove" && overlay.from === "details" ? overlay.event.id : undefined
  const overlayEvent = detailsId === undefined ? undefined : source.find((event) => event.id === detailsId)
  const overlayCards = overlay?.kind === "overflow" ? overlay.ids.flatMap((id) => {
    const event = source.find((record) => record.id === id)
    return event ? [card(event, `overflow/${overlay.date}/${id}`)] : []
  }) : []
  const headers = view === "month" ? dates.slice(0, rows[0]?.cells.length ?? 0) : dates
  return {
    heading, headingParts, todayDate, zoneLabel: ready ? zoneLabel(Number.isFinite(state.now) ? state.now : dayStart(state.date, zone), zone, locale) : "",
    ghost, ghostAnchor, weekdays: groups[0]?.days.slice(0, groups[0].columns).map(({ day }) => ({
      date: day.date, narrow: formatDate(day.date, locale, { weekday: "narrow" }), label: formatDate(day.date, locale, { weekday: "long" }),
    })) ?? [],
    locale, ready, invalidZone, timed, strip, headers: headers.map((date) => dayMap.get(date)!),
    columns: rows[0]?.cells.length ?? 0, rows, laneCount, scrollRow, agenda, groups, selectedDay,
    overlayEvent, overlayCards, snapMinutes, hasEvents: source.length > 0,
    invalidCount: ready ? state.events.length - state.events.filter((event) => normalizeEvent(event)).length : 0,
  }
}

export function editorValues(draft: EventInput, zone: string) {
  if (draft.allDay) return { start: draft.start, end: draft.end, startChoice: "", endChoice: "" }
  function local(value: string) {
    const instant = parseInstant(value)
    const { date, minute } = wallAt(instant, zone)
    const time = new Date(Math.round(minute * 60_000)).toISOString().slice(11, 23).replace(/:00\.000$/, "").replace(/\.000$/, "")
    return `${date}T${time}`
  }
  return { start: local(draft.start), end: local(draft.end), startChoice: draft.start, endChoice: draft.end }
}

export function editorInstants(value: string, zone: string) {
  const [date, time] = value.split("T")
  if (!date || !time || !isISODate(date)) return []
  const [hours, minutes, seconds = "0"] = time.split(":")
  return resolveWall(date, Number(hours) * 60 + Number(minutes) + Number(seconds) / 60, zone)
}

export function readEditor(form: FormData, draft: EventInput, zone: string): EventInput | string {
  const get = (key: string) => String(form.get(key) ?? "")
  const allDay = form.has("allDay")
  const start = get("start")
  const end = get("end")
  const edited = {
    ...draft, title: get("title"), calendarId: get("calendarId") || undefined, categoryId: get("categoryId") || undefined,
    location: get("location") || undefined, description: get("description") || undefined, url: get("url") || undefined,
  }
  if (allDay) return { ...edited, allDay, start, end }
  function instant(local: string, choice: string, original: string) {
    const candidates = editorInstants(local, zone)
    const [only] = candidates
    if (candidates.length === 1 && only !== undefined) return new Date(only).toISOString()
    const selected = choice || original
    return candidates.includes(parseInstant(selected)) ? selected : null
  }
  const startInstant = instant(start, get("startChoice"), draft.allDay ? "" : draft.start)
  const endInstant = instant(end, get("endChoice"), draft.allDay ? "" : draft.end)
  return startInstant && endInstant ? { ...edited, allDay, start: startInstant, end: endInstant }
    : "Choose a valid time and select an offset when the clock repeats."
}
