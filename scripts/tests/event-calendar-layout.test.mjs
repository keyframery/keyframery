import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import test from "node:test"
import ts from "typescript"

const require = createRequire(import.meta.url)
const modules = new Map()
function loadCore(name) {
  if (modules.has(name)) return modules.get(name).exports
  const file = new URL(`../../src/components/core/${name}.ts`, import.meta.url)
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const module = { exports: {} }
  modules.set(name, module)
  const localRequire = (specifier) => specifier.startsWith("@/components/core/")
    ? loadCore(specifier.split("/").at(-1))
    : require(specifier)
  new Function("require", "module", "exports", outputText)(localRequire, module, module.exports)
  return module.exports
}

const {
  normalizeEvent, eventCivilRange, coversDay, createEventIndex, eventsIntersect, layoutTimed, layoutSpans,
} = loadCore("event-calendar-layout")

const day = "2026-12-03"
const instant = (time) => `${day}T${time}:00Z`
const timed = (id, start = "09:00", end = "10:00") => (
  { id, title: id, allDay: false, start: instant(start), end: instant(end) }
)
const allDay = (id, start, end) => ({ id, title: id, allDay: true, start, end })

test("M03 normalizes timed inputs to UTC, preserving occurrence identity and app fields", () => {
  const occurrence = { seriesId: "rounds", recurrenceId: "2026-12-03", originalStart: "2026-12-03T09:00:00+05:30" }
  const input = { ...timed("rounds-3"), start: occurrence.originalStart, occurrence, location: "Room 4" }
  const event = normalizeEvent(input)
  assert.equal(event.start, "2026-12-03T03:30:00.000Z")
  assert.equal(event.end, "2026-12-03T10:00:00.000Z")
  assert.equal(event.location, "Room 4")
  assert.equal(event.occurrence, occurrence)
  assert.equal(normalizeEvent(event), event)
  const holiday = allDay("holiday", day, "2026-12-04")
  assert.equal(normalizeEvent(holiday), holiday)
})

test("M08 rejects impossible or nonpositive boundaries and events without stable IDs", () => {
  for (const event of [
    timed(""),
    { ...timed("missing title"), title: "   " },
    { ...timed("missing offset"), start: "2026-12-03T09:00:00" },
    { ...timed("impossible instant"), start: "2026-11-31T07:00:00Z" },
    { ...timed("invalid source zone"), timeZone: "Invalid/Zone" },
    timed("zero duration", "09:00", "09:00"),
    allDay("impossible date", "2026-02-29", "2026-03-01"),
    allDay("inverted", "2026-12-04", day),
  ]) assert.equal(normalizeEvent(event), null, event.id)
})

test("M03 an exclusive midnight end does not create an extra day and date-only events keep their dates", () => {
  const event = { ...timed("close"), end: "2026-12-04T00:00:00Z" }
  assert.deepEqual(eventCivilRange(event, "UTC"), { start: day, end: "2026-12-04" })
  assert.deepEqual(eventCivilRange(event, "Asia/Kolkata"), { start: day, end: "2026-12-05" })
  assert.equal(coversDay(event, "2026-12-04", "UTC"), false)
  assert.equal(coversDay(event, "2026-12-04", "Asia/Kolkata"), true)
  const holiday = allDay("holiday", day, "2026-12-04")
  assert.deepEqual(eventCivilRange(holiday, "Pacific/Honolulu"), { start: day, end: "2026-12-04" })
})

test("M11 intersections use half-open boundaries and an instant comparison for timed events", () => {
  assert.equal(eventsIntersect(timed("one"), timed("two", "10:00", "10:15")), false)
  assert.equal(eventsIntersect(timed("one"), timed("two", "09:45", "10:15")), true)
  assert.equal(eventsIntersect(timed("one"), allDay("day", day, "2026-12-04")), false)
  assert.equal(eventsIntersect(allDay("one", day, "2026-12-04"), allDay("two", "2026-12-04", "2026-12-05")), false)
  assert.equal(eventsIntersect(allDay("one", day, "2026-12-05"), allDay("two", "2026-12-04", "2026-12-05")), true)
  assert.equal(eventsIntersect(
    timed("one"),
    { ...timed("offset"), start: "2026-12-03T14:45:00+05:30", end: "2026-12-03T15:45:00+05:30" },
  ), true)
})

test("M12 the index includes earlier spans, caches by feed and zone, and reports duplicate and invalid inputs", () => {
  const feed = [
    allDay("long", "2026-10-22", "2026-12-04"),
    timed("day"),
    { ...timed("night", "22:00", "23:00"), end: "2026-12-04T01:00:00Z" },
    timed("day"),
    timed("invalid", "11:00", "10:00"),
  ]
  const index = createEventIndex(feed, "UTC")
  assert.equal(createEventIndex(feed, "UTC"), index)
  assert.notEqual(createEventIndex(feed, "Asia/Kolkata"), index)
  assert.deepEqual(index.invalidIds, ["day", "invalid"])
  assert.deepEqual(index.query({ start: "2026-12-04", end: "2026-12-05" }).map(({ id }) => id), ["night"])
  assert.deepEqual(index.query({ start: day, end: "2026-12-04" }).map(({ id }) => id), ["long", "day", "night"])
  assert.deepEqual(index.query({ start: day, end: day }), [])
})

test("M04 timed layout keeps peak cluster width and expands into truly free columns", () => {
  const result = layoutTimed([
    timed("a", "08:00", "10:00"),
    timed("b", "08:00", "08:30"),
    timed("c", "08:00", "08:30"),
    timed("d", "08:30", "09:00"),
    timed("e", "10:00", "10:30"),
  ], day, "UTC")
  assert.deepEqual(result.segments.map(({ event, column, columns, span }) => [event.id, column, columns, span]), [
    ["a", 0, 3, 1], ["b", 1, 3, 1], ["c", 2, 3, 1], ["d", 1, 3, 2], ["e", 0, 1, 1],
  ])
  assert.deepEqual(result.overflow, [])
})

test("M04 configured timed overflow lists every hidden event with deterministic ties", () => {
  const events = Array.from({ length: 80 }, (_, index) => timed(String(index).padStart(2, "0"))).reverse()
  const result = layoutTimed(events, day, "UTC", 4)
  assert.deepEqual(result.segments.map(({ event }) => event.id), ["00", "01", "02", "03"])
  assert.equal(result.overflow.length, 1)
  assert.equal(result.overflow[0].events.length, 76)
  assert.equal(result.overflow[0].events[0].id, "04")
  assert.equal(result.overflow[0].events.at(-1).id, "79")
})

test("M03 timed segments clip to each day and retain a stable occurrence ID", () => {
  const event = { ...timed("overnight", "22:00", "23:00"), end: "2026-12-04T02:00:00Z" }
  const [first] = layoutTimed([event], day, "UTC").segments
  const [last] = layoutTimed([event], "2026-12-04", "UTC").segments
  assert.equal(first.event, last.event)
  assert.notEqual(first.key, last.key)
  assert.equal(first.end, last.start)
  assert.equal(last.end - last.start, 2 * 3_600_000)
})

test("M08 a zone-skipped civil day has no timed segments or coverage", () => {
  const event = { ...timed("crossing"), start: "2011-12-30T09:00:00Z", end: "2011-12-30T11:00:00Z" }
  assert.equal(coversDay(event, "2011-12-30", "Pacific/Apia"), false)
  assert.deepEqual(layoutTimed([event], "2011-12-30", "Pacific/Apia"), { segments: [], overflow: [] })
})

test("M04 month packing prioritizes rails, keeps a hidden rail hidden across days, and counts hidden IDs by day", () => {
  const days = ["2026-12-02", day, "2026-12-04", "2026-12-05"]
  const result = layoutSpans([
    timed("appointment"),
    allDay("long", "2026-11-30", "2026-12-06"),
    allDay("overlap", day, "2026-12-08"),
  ], days, "UTC", 1)
  assert.equal(result.lanes, 1)
  assert.deepEqual(result.segments.map(({ event, start, end, lane, continuesBefore, continuesAfter }) => (
    [event.id, start, end, lane, continuesBefore, continuesAfter]
  )), [["long", 0, 4, 0, true, false]])
  assert.deepEqual([...result.hidden].map(([date, events]) => [date, events.map(({ id }) => id)]), [
    [day, ["overlap", "appointment"]],
    ["2026-12-04", ["overlap"]],
    ["2026-12-05", ["overlap"]],
  ])
})

test("M03 spans resume in a new row and do not reuse segment keys", () => {
  const event = allDay("print", "2026-12-04", "2026-12-09")
  const [before] = layoutSpans([event], [day, "2026-12-04", "2026-12-05", "2026-12-06"], "UTC").segments
  const [after] = layoutSpans([event], ["2026-12-07", "2026-12-08", "2026-12-09"], "UTC").segments
  assert.notEqual(before.key, after.key)
  assert.equal(before.event.id, after.event.id)
  assert.equal(before.continuesAfter, true)
  assert.equal(after.continuesBefore, true)
  assert.equal(after.continuesAfter, false)
})

test("M04 same-day timed month events pack in instant order even with different input offsets", () => {
  const later = timed("a-later", "15:00", "16:00")
  const earlier = { ...timed("z-earlier"), start: "2026-12-03T16:00:00+05:30", end: "2026-12-03T16:30:00+05:30" }
  const result = layoutSpans([later, earlier], [day], "UTC", 1)
  assert.equal(result.segments[0].event.id, earlier.id)
  assert.equal(result.hidden.get(day)[0].id, later.id)
})

test("one event starting close to another sends its whole group back to lanes", () => {
  const { segments } = layoutTimed([timed("long", "09:00", "11:00"), timed("inner", "10:00", "10:30"), timed("deep", "10:05", "11:30")], day, "UTC")
  assert.ok(segments.every((segment) => segment.depth === undefined))
  assert.deepEqual(segments.map((segment) => segment.columns), [3, 3, 3])
})

test("cascade needs every overlap to start at least the gap later; otherwise lanes stay", () => {
  const cascaded = layoutTimed([timed("a", "09:00", "12:00"), timed("b", "10:00", "11:00"), timed("c", "10:30", "11:30")], day, "UTC")
  assert.deepEqual(cascaded.segments.map((segment) => [segment.event.id, segment.depth]), [["a", 0], ["b", 1], ["c", 2]])
  const close = layoutTimed([timed("dr-rao", "15:00", "16:00"), timed("intake", "15:15", "16:15")], day, "UTC")
  assert.deepEqual(close.segments.map((segment) => [segment.event.id, segment.depth, segment.column, segment.columns]),
    [["dr-rao", undefined, 0, 2], ["intake", undefined, 1, 2]], "15 minutes apart sit side by side")
  const side = layoutTimed([timed("dr-rao", "15:00", "16:00"), timed("intake", "15:00", "16:15")], day, "UTC")
  assert.deepEqual(side.segments.map((segment) => [segment.event.id, segment.depth, segment.column, segment.columns]),
    [["intake", undefined, 0, 2], ["dr-rao", undefined, 1, 2]], "equal starts sit side by side, the longer first")
  const off = layoutTimed([timed("a", "09:00", "12:00"), timed("b", "10:00", "11:00")], day, "UTC", 4, 0)
  assert.deepEqual(off.segments.map((segment) => segment.depth), [undefined, undefined])
  const separate = layoutTimed([timed("a", "09:00", "10:00"), timed("b", "10:00", "11:00")], day, "UTC")
  assert.deepEqual(separate.segments.map((segment) => [segment.depth, segment.columns]), [[undefined, 1], [undefined, 1]])
})

test("cascade starts at a 30 minute gap: 29 minutes apart stay side by side, 30 stack", () => {
  const near = layoutTimed([timed("a", "15:00", "16:00"), timed("b", "15:29", "16:15")], day, "UTC")
  assert.deepEqual(near.segments.map((segment) => [segment.event.id, segment.depth, segment.column, segment.columns]),
    [["a", undefined, 0, 2], ["b", undefined, 1, 2]])
  const far = layoutTimed([timed("a", "15:00", "16:00"), timed("b", "15:30", "16:15")], day, "UTC")
  assert.deepEqual(far.segments.map((segment) => [segment.event.id, segment.depth, segment.columns]), [["a", 0, 1], ["b", 1, 1]])
})
