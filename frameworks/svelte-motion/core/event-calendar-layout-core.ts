import { addDays, isISODate } from "@ui-sdk/core/date"
import { civilAt, dayStart, isTimeZone, parseInstant, type CivilRange } from "$lib/components/keyframery/core/event-calendar-date-core"

export type Timing =
  | { allDay: true; start: string; end: string }
  | { allDay: false; start: string; end: string; timeZone?: string }

export type Occurrence = { seriesId: string; recurrenceId: string; originalStart: string }

export type EventInput = Timing & {
  title: string
  calendarId?: string
  categoryId?: string
  location?: string
  description?: string
  url?: string
  guests?: readonly { id: string; label: string }[]
  occurrence?: Occurrence
  version?: string
}

export type CalendarEvent = EventInput & { id: string }
export type CalendarChoice = { id: string; label: string; color?: string }
export type WorkingInterval = { weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6; start: string; end: string }

export type Mutation =
  | { kind: "create"; id: string; after: CalendarEvent }
  | { kind: "update" | "move" | "resize"; id: string; before: CalendarEvent; after: CalendarEvent }
  | { kind: "remove"; id: string; before: CalendarEvent; scope?: RemoveScope }

/* Which loaded occurrences a removal takes: the one event, it and the later ones in its series, or the whole series. */
export type RemoveScope = "this" | "following" | "all"

export type ChangeResult = { accepted: true } | { accepted: false; message: string }
export type Validate = (mutation: Mutation, context: {
  phase: "preview" | "commit"
  events: readonly CalendarEvent[]
  timeZone: string
}) => true | { message: string }

export function normalizeEvent(event: CalendarEvent): CalendarEvent | null {
  if (!event || typeof event.id !== "string" || !event.id.trim()
    || typeof event.title !== "string" || !event.title.trim()) return null
  if (event.allDay === true) {
    return isISODate(event.start) && isISODate(event.end) && event.start < event.end ? event : null
  }
  if (event.allDay !== false || typeof event.start !== "string" || typeof event.end !== "string") return null
  if (event.timeZone !== undefined && (typeof event.timeZone !== "string" || !isTimeZone(event.timeZone))) return null
  const start = parseInstant(event.start)
  const end = parseInstant(event.end)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return null
  const utcStart = new Date(start).toISOString()
  const utcEnd = new Date(end).toISOString()
  if (!isISODate(utcStart.slice(0, 10)) || !isISODate(utcEnd.slice(0, 10))) return null
  return utcStart === event.start && utcEnd === event.end ? event : { ...event, start: utcStart, end: utcEnd }
}

export function eventCivilRange(event: Timing, zone: string): CivilRange {
  if (event.allDay) return { start: event.start, end: event.end }
  return {
    start: civilAt(parseInstant(event.start), zone),
    end: addDays(civilAt(parseInstant(event.end) - 1, zone), 1),
  }
}

export function coversDay(event: Timing, day: string, zone: string): boolean {
  if (event.allDay) return event.start <= day && day < event.end
  const start = dayStart(day, zone)
  const end = dayStart(addDays(day, 1), zone)
  return start < end && parseInstant(event.start) < end && start < parseInstant(event.end)
}

export function visibleEventsInRange(
  events: readonly CalendarEvent[], range: CivilRange, zone: string,
  calendarIds: readonly string[] | null, eventFilter?: (event: CalendarEvent) => boolean,
) {
  if (!range.start || !isTimeZone(zone)) return []
  return createEventIndex(events, zone).query(range).filter((event) =>
    (calendarIds === null || calendarIds.includes(event.calendarId ?? "")) && eventFilter?.(event) !== false)
}

export function eventsIntersect(left: Timing, right: Timing): boolean {
  if (left.allDay !== right.allDay) return false
  if (left.allDay) return left.start < right.end && right.start < left.end
  return parseInstant(left.start) < parseInstant(right.end) && parseInstant(right.start) < parseInstant(left.end)
}

type IndexEntry = CivilRange & { event: CalendarEvent }
type IndexNode = IndexEntry & { maxEnd: string; left?: IndexNode; right?: IndexNode }

export type EventIndex = {
  events: readonly CalendarEvent[]
  invalidIds: readonly string[]
  query: (range: CivilRange) => readonly CalendarEvent[]
}

const indexes = new WeakMap<readonly CalendarEvent[], Map<string, EventIndex>>()

function compareText(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Cache a balanced interval tree by immutable input array and display zone. */
export function createEventIndex(input: readonly CalendarEvent[], zone: string): EventIndex {
  let byZone = indexes.get(input)
  if (!byZone) {
    byZone = new Map()
    indexes.set(input, byZone)
  }
  const cached = byZone.get(zone)
  if (cached) return cached

  const events: CalendarEvent[] = []
  const invalidIds: string[] = []
  const seen = new Set<string>()
  const entries: IndexEntry[] = []
  for (const source of input) {
    const event = normalizeEvent(source)
    if (!event || seen.has(event.id)) {
      invalidIds.push(typeof source?.id === "string" ? source.id : "")
      continue
    }
    seen.add(event.id)
    events.push(event)
    entries.push({ ...eventCivilRange(event, zone), event })
  }
  entries.sort((a, b) => compareText(a.start, b.start) || compareText(a.event.id, b.event.id))

  function tree(lo: number, hi: number): IndexNode | undefined {
    if (lo >= hi) return undefined
    const middle = (lo + hi) >>> 1
    const entry = entries[middle]! // The tree descends only into nonempty slices.
    const left = tree(lo, middle)
    const right = tree(middle + 1, hi)
    let maxEnd = entry.end
    if (left && left.maxEnd > maxEnd) maxEnd = left.maxEnd
    if (right && right.maxEnd > maxEnd) maxEnd = right.maxEnd
    return { ...entry, maxEnd, left, right }
  }

  const root = tree(0, entries.length)
  const result: EventIndex = {
    events,
    invalidIds,
    query(range) {
      if (range.start >= range.end) return []
      const hits: CalendarEvent[] = []
      function visit(node: IndexNode | undefined) {
        if (!node || node.maxEnd <= range.start) return
        visit(node.left)
        if (node.start >= range.end) return
        if (node.end > range.start) hits.push(node.event)
        visit(node.right)
      }
      visit(root)
      return hits
    },
  }
  byZone.set(zone, result)
  return result
}

type Clip = { key: string; event: CalendarEvent; start: number; end: number }
/**
 * `column`, `columns` and `span` place an event in side-by-side lanes. `depth` is set instead when the
 * group cascades: every overlap in it starts at least `cascadeMinutes` after the event it overlaps, so a
 * later event is drawn indented over the earlier one and keeps most of the column's width.
 */
export type TimedSegment = Clip & { column: number; columns: number; span: number; depth?: number }
export type TimedOverflow = { start: number; end: number; events: CalendarEvent[] }

function limitOf(value: number, fallback: number) {
  return Number.isInteger(value) && value > 0 ? value : fallback
}

function earlierThan(a: Clip, b: Clip) {
  return a.start - b.start || b.end - a.end || compareText(a.event.id, b.event.id)
}

// Each lane is sorted and non-overlapping, so the first interval that ends
// after this event starts is the only entry we need to test for width reuse.
function laneOverlaps(lane: readonly Clip[], event: Clip) {
  let lo = 0
  let hi = lane.length
  while (lo < hi) {
    const middle = (lo + hi) >>> 1
    if (lane[middle]!.end <= event.start) lo = middle + 1
    else hi = middle
  }
  const next = lane[lo]
  return next !== undefined && next.start < event.end
}

export function layoutTimed(events: readonly CalendarEvent[], day: string, zone: string, limit = 4, cascadeMinutes = 30) {
  const first = dayStart(day, zone)
  const last = dayStart(addDays(day, 1), zone)
  const segments: TimedSegment[] = []
  const overflow: TimedOverflow[] = []
  if (!(first < last)) return { segments, overflow }

  const clips: Clip[] = []
  for (const event of events) {
    if (event.allDay) continue
    const start = Math.max(first, parseInstant(event.start))
    const end = Math.min(last, parseInstant(event.end))
    if (start < end) clips.push({ key: JSON.stringify([event.id, day, "time"]), event, start, end })
  }
  clips.sort(earlierThan)

  let lanes: Clip[][] = []
  let group: Clip[] = []
  let groupEnd = -Infinity
  const maxLanes = limitOf(limit, 4)
  const gap = Math.max(0, cascadeMinutes) * 60_000
  // A group cascades when no two overlapping events start closer than `gap`. Depth is one more than the
  // deepest earlier event it overlaps, capped so a long chain still leaves room for titles.
  function cascade(clips: readonly Clip[]) {
    if (clips.length < 2 || gap === 0 || lanes.flat().length !== clips.length) return null
    const depths: number[] = []
    for (const [index, clip] of clips.entries()) {
      let depth = 0
      for (let earlier = 0; earlier < index; earlier++) {
        const other = clips[earlier]!
        if (other.end <= clip.start) continue
        if (clip.start - other.start < gap) return null
        depth = Math.max(depth, depths[earlier]! + 1)
      }
      if (depth > 3) return null
      depths.push(depth)
    }
    return depths
  }
  function completeGroup() {
    const depths = cascade(group)
    if (depths) {
      for (const [index, clip] of group.entries()) segments.push({ ...clip, column: 0, columns: 1, span: 1, depth: depths[index] })
      lanes = []
      group = []
      return
    }
    group = []
    for (const [column, lane] of lanes.entries()) {
      for (const event of lane) {
        let span = 1
        while (column + span < lanes.length && !laneOverlaps(lanes[column + span]!, event)) span++
        segments.push({ ...event, column, columns: lanes.length, span })
      }
    }
    lanes = []
  }

  for (const clip of clips) {
    if (clip.start >= groupEnd) completeGroup()
    groupEnd = Math.max(groupEnd, clip.end)
    group.push(clip)
    // Every lane is seeded with its first clip when it is allocated.
    const free = lanes.find((lane) => lane.at(-1)!.end <= clip.start)
    if (free) free.push(clip)
    else if (lanes.length < maxLanes) lanes.push([clip])
    else {
      const current = overflow.at(-1)
      if (current && clip.start < current.end) {
        current.end = Math.max(current.end, clip.end)
        current.events.push(clip.event)
      } else {
        overflow.push({ start: clip.start, end: clip.end, events: [clip.event] })
      }
    }
  }
  completeGroup()
  segments.sort(earlierThan)
  return { segments, overflow }
}

export type SpanSegment = Clip & { lane: number; continuesBefore: boolean; continuesAfter: boolean }

export function layoutSpans(events: readonly CalendarEvent[], days: readonly string[], zone: string, limit = 3) {
  const segments: SpanSegment[] = []
  const hidden = new Map<string, CalendarEvent[]>()
  const maxLanes = limitOf(limit, 3)
  const candidates: Omit<SpanSegment, "lane">[] = []
  for (const event of events) {
    const interval = eventCivilRange(event, zone)
    let start = -1
    for (let column = 0; column <= days.length; column++) {
      const day = days[column]
      if (day && day >= interval.start && day < interval.end && coversDay(event, day, zone)) {
        if (start < 0) start = column
        continue
      }
      if (start < 0) continue
      // A span starts and extends only on columns with a date.
      const firstDay = days[start]!
      const lastDay = days[column - 1]!
      candidates.push({
        event,
        key: JSON.stringify([event.id, firstDay, lastDay, "span"]),
        start,
        end: column,
        continuesBefore: interval.start < firstDay,
        continuesAfter: interval.end > addDays(lastDay, 1),
      })
      start = -1
    }
  }
  candidates.sort((a, b) => {
    const aSpan = a.event.allDay || a.end - a.start > 1
    const bSpan = b.event.allDay || b.end - b.start > 1
    const rank = Number(bSpan) - Number(aSpan) || a.start - b.start || b.end - a.end
    if (rank) return rank
    if (!a.event.allDay && !b.event.allDay) {
      const start = parseInstant(a.event.start) - parseInstant(b.event.start)
      if (start) return start
      const end = parseInstant(b.event.end) - parseInstant(a.event.end)
      if (end) return end
    }
    return compareText(a.event.id, b.event.id)
  })

  // Priority sorting can place a timed entry before, after or between rails
  // already occupying a lane. At most seven columns fit in a week row.
  const occupied: boolean[][] = []
  for (const candidate of candidates) {
    const { start, end } = candidate
    const free = occupied.findIndex((lane) => !lane.slice(start, end).some(Boolean))
    const lane = free >= 0 ? free : occupied.length
    if (lane >= maxLanes) {
      for (let column = start; column < end; column++) {
        const day = days[column]! // The candidate covers this column.
        const items = hidden.get(day)
        if (items) items.push(candidate.event)
        else hidden.set(day, [candidate.event])
      }
      continue
    }
    occupied[lane] ??= Array.from({ length: days.length }, () => false)
    occupied[lane].fill(true, start, end)
    segments.push({ ...candidate, lane })
  }
  return { segments, hidden, lanes: occupied.length }
}
