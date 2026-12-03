import { addDays, daysBetween, firstDayOfWeek, formatDate, isISODate } from "@ui-sdk/core/date"
import { civilAt, formatClock, parseInstant, type CivilRange, type View } from "$lib/components/keyframery/core/event-calendar-date-core"
import type { CalendarChoice, CalendarEvent, Mutation, Timing, Validate, WorkingInterval } from "$lib/components/keyframery/core/event-calendar-layout-core"
import type { ChangeDetails } from "@ui-sdk/core"

export type CalendarChange = ChangeDetails & { mutation: Mutation }
export type RangeChange = { visibleRange: CivilRange; fetchRange: CivilRange; view: View; timeZone: string }
export type BackgroundRange = Timing & { id: string; label: string; color?: string; calendarId?: string }
export type EventStatus = { status: "pending" | "failed"; message?: string }

export type LedgerOptions = {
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

type DateDisplay = { view: View; options: EventCalendarOptions; inheritedLocale: string; visibleRange: CivilRange; compact: boolean }

export function isDateAvailable(date: string, options: EventCalendarOptions) {
  return Boolean(date) && clampDate(date, options) === date
}

export function dateList(range: CivilRange) {
  return range.start ? Array.from({ length: Math.max(0, daysBetween(range.start, range.end)) }, (_, i) => addDays(range.start, i)) : []
}

export function displayDates(state: DateDisplay, range = state.visibleRange) {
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

