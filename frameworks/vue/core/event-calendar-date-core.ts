import { addDays, addMonths, addYears, isISODate, monthGrid, startOfWeek } from "@ui-sdk/core/date"

export type View = "month" | "week" | "day" | "agenda" | "year"
export type CivilRange = { start: string; end: string }
export type HourCycle = "locale" | "h12" | "h23"

const MINUTE = 60_000
const DAY = 1440 * MINUTE
const SAMPLE = 6 * 60 * MINUTE
const INSTANT = /^(\d{4}-\d{2}-\d{2})[Tt]((?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)(?:\.(\d+))?([Zz]|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/

export function parseInstant(value: string): number {
  const [, date, clock, fraction = "", offset] = INSTANT.exec(value) ?? []
  if (!date || !clock || !offset || !isISODate(date)) return NaN
  const milliseconds = fraction.slice(0, 3).padEnd(3, "0")
  return Date.parse(`${date}T${clock}.${milliseconds}${offset.toUpperCase()}`)
}

export function parseClock(value: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN
}

export function safeLink(value?: string): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol === "https:" || url.protocol === "http:") return url.href
  } catch {
    return undefined
  }
}

type OffsetInterval = { start: number; end: number; offset: number }

type ZoneMap = {
  formatter: Intl.DateTimeFormat
  days: Map<string, readonly OffsetInterval[]>
}

const zones = new Map<string, ZoneMap>()
const clocks = new Map<string, Intl.DateTimeFormat>()

function zoneMap(zone: string): ZoneMap {
  const cached = zones.get(zone)
  if (cached) return cached

  // Intl also accepts numeric offset IDs on some engines. The API requires a named zone.
  if (typeof zone !== "string" || !zone || /^[+-]/.test(zone)) {
    throw new RangeError("Enter a supported IANA time zone.")
  }
  const formatter = new Intl.DateTimeFormat("en-US", {
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: zone,
    year: "numeric", month: "2-digit", day: "2-digit", era: "short",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  })
  const map = { formatter, days: new Map<string, readonly OffsetInterval[]>() }
  zones.set(zone, map)
  return map
}

export function isTimeZone(zone: string): boolean {
  try {
    zoneMap(zone)
    return true
  } catch {
    return false
  }
}

function project(instant: number, formatter: Intl.DateTimeFormat) {
  const fields = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]))
  const year = Number(fields.year)
  // setUTCFullYear also handles years 1–99, which Date.UTC interprets as 1901–1999.
  const wall = new Date(0)
  wall.setUTCFullYear(fields.era === "BC" ? 1 - year : year, Number(fields.month) - 1, Number(fields.day))
  const milliseconds = ((instant % 1000) + 1000) % 1000
  wall.setUTCHours(Number(fields.hour), Number(fields.minute), Number(fields.second), milliseconds)
  const timestamp = wall.toISOString()
  return {
    date: timestamp.slice(0, timestamp.indexOf("T")),
    minute: Number(fields.hour) * 60 + Number(fields.minute) + (Number(fields.second) * 1000 + milliseconds) / MINUTE,
    offset: wall.getTime() - instant,
  }
}

export function wallAt(instant: number, zone: string): { date: string; minute: number; offset: number } {
  return project(instant, zoneMap(zone).formatter)
}

export function civilAt(instant: number, zone: string): string {
  return wallAt(instant, zone).date
}

function utcMidnight(date: string): number {
  return Date.parse(date + "T00:00:00Z")
}

function offsetIntervals(date: string, zone: string): readonly OffsetInterval[] {
  const { formatter, days } = zoneMap(zone)
  const cached = days.get(date)
  if (cached) return cached

  // Bound the search on both sides of the civil day, including date-line shifts.
  // Intl exposes offsets by projection. Refine a change to a second to preserve
  // historical transitions whose offsets aren't whole minutes.
  const midnight = utcMidnight(date)
  const first = midnight - 2 * DAY
  const last = midnight + 3 * DAY
  let start = first
  let offset = project(start, formatter).offset
  const intervals: OffsetInterval[] = []
  for (let sample = first + SAMPLE; sample <= last; sample += SAMPLE) {
    const nextOffset = project(sample, formatter).offset
    if (nextOffset === offset) continue

    let lo = (sample - SAMPLE) / 1000
    let hi = sample / 1000
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2)
      if (project(mid * 1000, formatter).offset === offset) lo = mid
      else hi = mid
    }
    const transition = hi * 1000
    intervals.push({ start, end: transition, offset })
    start = transition
    offset = nextOffset
  }
  intervals.push({ start, end: last, offset })
  if (days.size >= 256) {
    const oldest = days.keys().next()
    if (!oldest.done) days.delete(oldest.value)
  }
  days.set(date, intervals)
  return intervals
}

function civilCandidates(wall: number, intervals: readonly OffsetInterval[]): number[] {
  const instants: number[] = []
  for (const { start, end, offset } of intervals) {
    const candidate = wall - offset
    // The interval's offset is valid only between its two transition instants.
    if (candidate >= start && candidate < end) instants.push(candidate)
  }
  return instants
}

export function resolveWall(date: string, minute: number, zone: string): number[] {
  if (!isISODate(date) || !Number.isFinite(minute) || minute < 0 || minute >= 1440) return []
  const wall = utcMidnight(date) + Math.round(minute * MINUTE)
  return civilCandidates(wall, offsetIntervals(date, zone)).filter((instant) => {
    const projected = wallAt(instant, zone)
    return projected.date === date && Math.round(projected.minute * MINUTE) === wall - utcMidnight(date)
  })
}

export function dayStart(date: string, zone: string): number {
  if (!isISODate(date)) return NaN
  const midnight = utcMidnight(date)
  // Skipped civil days share the next day's lower boundary and have no elapsed duration.
  for (const { start, end, offset } of offsetIntervals(date, zone)) {
    const first = Math.max(start, midnight - offset)
    if (first < end) return first
  }
  return NaN
}

export type TimeAxisRow = { minute: number; repeat: number; instants: (number | null)[] }

export function timeAxis(days: readonly string[], snap: number, zone: string): TimeAxisRow[] {
  if (!Number.isInteger(snap) || snap <= 0 || 60 % snap !== 0) throw new RangeError("Snap must be a positive divisor of 60.")
  const columns = days.map((date) => ({ midnight: utcMidnight(date), intervals: offsetIntervals(date, zone) }))
  const rows = Array.from({ length: 1440 / snap }, (_, index) => {
    const minute = index * snap
    const candidates = columns.map(({ midnight, intervals }) => civilCandidates(midnight + minute * MINUTE, intervals))
    return { minute, candidates, count: Math.max(1, ...candidates.map((instants) => instants.length)) }
  })

  const result: TimeAxisRow[] = []
  const append = ({ minute, candidates }: (typeof rows)[number], repeat: number) => {
    result.push({ minute, repeat, instants: candidates.map((instants) => instants[repeat] ?? null) })
  }

  for (let index = 0; index < rows.length;) {
    const first = rows[index]
    if (!first) break
    if (first.count === 1) {
      append(first, 0)
      index++
      continue
    }
    // Repeat an entire clock block so its rows stay in elapsed-time order.
    let end = index + 1
    let count = first.count
    for (let next = rows[end]; next && next.count > 1; next = rows[end]) {
      count = Math.max(count, next.count)
      end++
    }
    const block = rows.slice(index, end)
    for (let repeat = 0; repeat < count; repeat++) {
      for (const row of block) append(row, repeat)
    }
    index = end
  }
  return result
}

export function axisPosition(rows: readonly TimeAxisRow[], column: number, instant: number, snap: number): number {
  let precedingRow = -1
  let precedingInstant = 0
  for (const [index, { instants }] of rows.entries()) {
    const slot = instants[column]
    if (slot == null) continue
    if (slot > instant) return precedingRow < 0 ? index : precedingRow + Math.min(1, (instant - precedingInstant) / (snap * MINUTE))
    precedingRow = index
    precedingInstant = slot
  }
  return precedingRow < 0 ? 0 : precedingRow + Math.min(1, (instant - precedingInstant) / (snap * MINUTE))
}

export function formatClock(
  instant: number,
  zone: string,
  locale: string,
  hourCycle: HourCycle = "locale",
  offset = false,
): string {
  zoneMap(zone)
  const key = JSON.stringify([zone, locale, hourCycle, offset])
  let formatter = clocks.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      timeZone: zone, hour: "numeric", minute: "2-digit",
      hourCycle: hourCycle === "locale" ? undefined : hourCycle,
      timeZoneName: offset ? "shortOffset" : undefined,
    })
    clocks.set(key, formatter)
  }
  return formatter.format(instant)
}

export function periodRange(date: string, view: View, weekStartsOn: number, agendaDays: number, fixedWeeks: boolean): CivilRange {
  if (view === "year") {
    const start = date.slice(0, 4) + "-01-01"
    return { start, end: addYears(start, 1) }
  }
  if (view === "month") {
    const weeks = monthGrid(date, { weekStartsOn, fixedWeeks })
    const start = weeks[0]?.[0]
    const last = weeks.at(-1)?.[6]
    if (!start || !last) throw new RangeError("The calendar month is unavailable.")
    return { start, end: addDays(last, 1) }
  }
  const start = view === "week" ? startOfWeek(date, weekStartsOn) : date
  const count = view === "week" ? 7 : view === "agenda" ? agendaDays : 1
  return { start, end: addDays(start, count) }
}

export function stepDate(date: string, view: View, delta: number, agendaDays: number): string {
  if (view === "month") return addMonths(date, delta)
  if (view === "year") return addYears(date, delta)
  const count = view === "week" ? 7 : view === "agenda" ? agendaDays : 1
  return addDays(date, count * delta)
}

const hours = new Map<string, Intl.DateTimeFormat>()
const ranges = new Map<string, Intl.DateTimeFormat>()
const units = new Map<string, Intl.NumberFormat>()
const zoneNames = new Map<string, Intl.DateTimeFormat>()

/** An hour label split into the number and its day period: "9" + "AM", or "09" + "" in 24-hour locales. */
export function formatHour(instant: number, zone: string, locale: string, hourCycle: HourCycle = "locale"): { hour: string; period: string } {
  const key = JSON.stringify([zone, locale, hourCycle])
  let formatter = hours.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { timeZone: zone, hour: "numeric", hourCycle: hourCycle === "locale" ? undefined : hourCycle })
    hours.set(key, formatter)
  }
  const parts = formatter.formatToParts(instant)
  const hour = parts.filter((part) => part.type === "hour").map((part) => part.value).join("")
  const period = parts.filter((part) => part.type === "dayPeriod").map((part) => part.value).join("")
  return hour ? { hour, period } : { hour: formatter.format(instant), period: "" }
}

/** "3:00 – 4:30 PM"; with the weekday when the range crosses a date or `withDay` is set. */
export function formatRange(start: number, end: number, zone: string, locale: string, hourCycle: HourCycle = "locale", withDay = false): string {
  const crosses = civilAt(start, zone) !== civilAt(Math.max(start, end - 1), zone)
  const key = JSON.stringify([zone, locale, hourCycle, withDay, crosses])
  let formatter = ranges.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      timeZone: zone, hour: "numeric", minute: "2-digit", hourCycle: hourCycle === "locale" ? undefined : hourCycle,
      weekday: withDay || crosses ? "short" : undefined,
      // A range over midnight names both days in full, so "Thu, Dec 3, 11 PM – Fri, Dec 4, 1 AM" reads plainly.
      month: crosses ? "short" : undefined, day: crosses ? "numeric" : undefined,
    })
    ranges.set(key, formatter)
  }
  if (!(end > start)) return formatter.format(start)
  return formatter.formatRange(start, end)
}

function unit(locale: string, name: "day" | "hour" | "minute") {
  const key = locale + name
  let formatter = units.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: "unit", unit: name, unitDisplay: name === "day" ? "long" : "short" })
    units.set(key, formatter)
  }
  return formatter
}

/** "1 h 30 min", "45 min", "2 days". English uses the compact "h"; other locales use their own short units. */
export function formatDuration(ms: number, locale: string): string {
  const minutes = Math.round(Math.abs(ms) / MINUTE)
  if (minutes > 0 && minutes % 1440 === 0) return unit(locale, "day").format(minutes / 1440)
  // Past a day, lead with the days: "1 day 1 h", not "25 h".
  if (minutes > 1440) return unit(locale, "day").format(Math.floor(minutes / 1440)) + " " + formatDuration((minutes % 1440) * MINUTE, locale)
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const english = /^en\b/i.test(locale)
  const hourText = h === 0 ? "" : english ? `${h} h` : unit(locale, "hour").format(h)
  const minuteText = m === 0 && h > 0 ? "" : unit(locale, "minute").format(m)
  return [hourText, minuteText].filter(Boolean).join(" ")
}

/** "+30 min", "−1 h 15 min", "+1 day"; empty when nothing changed. */
export function formatDelta(ms: number, locale: string): string {
  if (Math.round(ms / MINUTE) === 0) return ""
  return (ms > 0 ? "+" : "−") + formatDuration(ms, locale)
}

/** The zone's short name for a date, like "EST" or "GMT+5:30". */
export function zoneLabel(instant: number, zone: string, locale: string): string {
  const key = zone + locale
  let formatter = zoneNames.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" })
    zoneNames.set(key, formatter)
  }
  return formatter.formatToParts(instant).find((part) => part.type === "timeZoneName")?.value ?? zone
}
