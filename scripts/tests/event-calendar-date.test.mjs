import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import test from "node:test"
import { pathToFileURL } from "node:url"
import ts from "typescript"

const require = createRequire(import.meta.url)
const source = readFileSync(new URL("../../src/components/core/event-calendar-date.ts", import.meta.url), "utf8")
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
})
const moduleUrl = "data:text/javascript;base64," + Buffer.from(outputText.replace(
  /from "@ui-sdk\/core\/date"/g,
  `from ${JSON.stringify(pathToFileURL(require.resolve("@ui-sdk/core/date")).href)}`,
)).toString("base64")
const {
  axisPosition, civilAt, dayStart, formatClock, formatDelta, formatDuration, formatHour, formatRange, isTimeZone,
  parseClock, parseInstant, periodRange, resolveWall, safeLink, stepDate, timeAxis, wallAt, zoneLabel,
} = await import(moduleUrl)

const toIso = (instants) => instants.map((instant) => new Date(instant).toISOString())

test("parses explicit RFC 3339 offsets and rejects impossible or ambiguous input", () => {
  assert.equal(parseInstant("2024-02-29T00:30:00+05:30"), Date.UTC(2024, 1, 28, 19))
  assert.equal(parseInstant("2026-12-04t15:30:17.123z"), Date.UTC(2026, 11, 4, 15, 30, 17, 123))
  assert.equal(parseInstant("2026-12-04T15:30:17.12Z"), Date.UTC(2026, 11, 4, 15, 30, 17, 120))
  assert.equal(parseInstant("2026-12-04T15:30:17.123456Z"), Date.UTC(2026, 11, 4, 15, 30, 17, 123))
  for (const value of ["2026-02-29T00:00:00Z", "2024-02-30T00:00:00Z", "2026-12-03T15:00", "2026-12-03T15:00:00",
    "2026-12-03T24:00:00Z", "2026-12-03T15:00:60Z", "2026-12-03T15:00:00+24:00", "2026-12-03"]) {
    assert.ok(Number.isNaN(parseInstant(value)), value)
  }
  assert.equal(parseClock("08:45"), 525)
  assert.ok(Number.isNaN(parseClock("24:00")))
  assert.ok(Number.isNaN(parseClock("8:00")))
})

test("projects a source instant across dates and preserves off-snap milliseconds", () => {
  const instant = Date.parse("2026-12-03T19:00:14.500Z")
  const wall = wallAt(instant, "Asia/Kolkata")
  assert.deepEqual(wall, { date: "2026-12-04", minute: 30 + 14_500 / 60_000, offset: 19_800_000 })
  assert.deepEqual(resolveWall(wall.date, wall.minute, "Asia/Kolkata"), [instant])
  assert.equal(civilAt(instant, "America/New_York"), "2026-12-03")
  assert.equal(isTimeZone("UTC"), true)
  assert.equal(isTimeZone("Mars/Olympus"), false)
  assert.equal(isTimeZone("+05:30"), false)
  assert.throws(() => civilAt(instant, "Mars/Olympus"), RangeError)
})

test("New York spring gap has no targets and a 23-hour civil interval", () => {
  const date = "2026-03-08"
  const zone = "America/New_York"
  assert.deepEqual(resolveWall(date, 135, zone), [])
  assert.deepEqual(toIso(resolveWall(date, 180, zone)), ["2026-03-08T07:00:00.000Z"])
  assert.equal((dayStart("2026-03-09", zone) - dayStart(date, zone)) / 3_600_000, 23)
  const rows = timeAxis([date, "2026-03-09"], 15, zone)
  assert.equal(rows.length, 96)
  assert.equal(rows[9].instants[0], null)
  assert.notEqual(rows[9].instants[1], null)
  assert.throws(() => timeAxis([date], 7, zone), RangeError)
})

test("New York repeat duplicates the block in chronological order with shared-axis padding", () => {
  const date = "2026-11-01"
  const zone = "America/New_York"
  const candidates = resolveWall(date, 90, zone)
  assert.deepEqual(toIso(candidates), ["2026-11-01T05:30:00.000Z", "2026-11-01T06:30:00.000Z"])
  const rows = timeAxis([date, "2026-11-02"], 15, zone)
  assert.deepEqual(rows.slice(4, 12).map(({ minute, repeat }) => [minute, repeat]), [
    [60, 0], [75, 0], [90, 0], [105, 0], [60, 1], [75, 1], [90, 1], [105, 1],
  ])
  assert.ok(rows.slice(8, 12).every((row) => row.instants[1] === null))
  assert.equal(axisPosition(rows, 0, candidates[0], 15), 6)
  assert.equal(axisPosition(rows, 0, candidates[1], 15), 10)
  assert.equal(axisPosition(rows, 0, candidates[1] + 7.5 * 60_000, 15), 10.5)
  assert.equal(formatClock(candidates[0], zone, "en-GB", "h23", true), "01:30 GMT-4")
  assert.equal(formatClock(candidates[1], zone, "en-GB", "h23", true), "01:30 GMT-5")
  assert.match(formatClock(candidates[0], zone, "en-US", "h12"), /^1:30\sAM$/)
  assert.match(formatClock(candidates[0], zone, "ar-EG", "h23"), /٠١:٣٠/)
})

test("Lord Howe resolves half-hour shifts in both directions", () => {
  const zone = "Australia/Lord_Howe"
  assert.deepEqual(toIso(resolveWall("2026-04-05", 105, zone)), [
    "2026-04-04T14:45:00.000Z", "2026-04-04T15:15:00.000Z",
  ])
  assert.equal(timeAxis(["2026-04-05"], 15, zone).length, 98)
  assert.deepEqual(resolveWall("2026-10-04", 135, zone), [])
  assert.deepEqual(toIso(resolveWall("2026-10-04", 150, zone)), ["2026-10-03T15:30:00.000Z"])
})

test("midnight movements and a skipped date retain exact day boundaries", () => {
  const zone = "Pacific/Apia"
  assert.deepEqual(resolveWall("2011-12-30", 12 * 60, zone), [])
  assert.ok(timeAxis(["2011-12-30"], 30, zone).every((row) => row.instants[0] === null))
  assert.equal(dayStart("2011-12-30", zone), dayStart("2011-12-31", zone))
  assert.ok(Number.isNaN(dayStart("2011-12-32", zone)))
  assert.equal(new Date(dayStart("2011-12-30", zone)).toISOString(), "2011-12-30T10:00:00.000Z")
  assert.deepEqual(resolveWall("2018-11-04", 0, "America/Sao_Paulo"), [])
  assert.equal(new Date(dayStart("2018-11-04", "America/Sao_Paulo")).toISOString(), "2018-11-04T03:00:00.000Z")
})

test("historical sub-minute offsets and years below 100 resolve without rounding or rebasing", () => {
  assert.deepEqual(toIso(resolveWall("1911-03-10", 1435, "Europe/Paris")), [
    "1911-03-10T23:45:39.000Z", "1911-03-10T23:55:00.000Z",
  ])
  assert.deepEqual(toIso(resolveWall("0096-02-29", 0, "UTC")), ["0096-02-29T00:00:00.000Z"])
})

test("period ranges are exclusive and respect leap years, spill days and chosen week start", () => {
  assert.deepEqual(periodRange("2024-02-29", "year", 1, 7, true), { start: "2024-01-01", end: "2025-01-01" })
  assert.deepEqual(periodRange("2026-12-03", "month", 1, 7, false), { start: "2026-11-30", end: "2027-01-04" })
  assert.deepEqual(periodRange("2026-12-03", "month", 1, 7, true), { start: "2026-11-30", end: "2027-01-11" })
  assert.deepEqual(periodRange("2026-12-03", "week", 1, 7, true), { start: "2026-11-30", end: "2026-12-07" })
  assert.deepEqual(periodRange("2026-12-03", "week", 0, 7, true), { start: "2026-11-29", end: "2026-12-06" })
  assert.deepEqual(periodRange("2026-12-03", "day", 1, 7, true), { start: "2026-12-03", end: "2026-12-04" })
  assert.deepEqual(periodRange("2026-12-03", "agenda", 1, 10, true), { start: "2026-12-03", end: "2026-12-13" })
  assert.equal(stepDate("2024-01-31", "month", 1, 7), "2024-02-29")
  assert.equal(stepDate("2024-02-29", "year", -1, 7), "2023-02-28")
  assert.equal(stepDate("2026-12-03", "week", 1, 7), "2026-12-10")
  assert.equal(stepDate("2026-12-03", "day", -1, 7), "2026-12-02")
  assert.equal(stepDate("2026-12-03", "agenda", -1, 10), "2026-11-23")
})

test("link projection only permits HTTP and HTTPS", () => {
  assert.equal(safeLink("https://clinic.example/visits/123"), "https://clinic.example/visits/123")
  assert.equal(safeLink("http://clinic.example/visits/123"), "http://clinic.example/visits/123")
  for (const value of [undefined, "", "/relative", "javascript:alert(1)", "data:text/plain,hi", "file:///etc/passwd"]) {
    assert.equal(safeLink(value), undefined)
  }
})

test("hour labels split the number from the day period and keep 24-hour locales plain", () => {
  const nine = Date.UTC(2026, 11, 3, 14)
  assert.deepEqual(formatHour(nine, "America/New_York", "en-US"), { hour: "9", period: "AM" })
  assert.deepEqual(formatHour(nine, "America/New_York", "en-US", "h23"), { hour: "09", period: "" })
  assert.equal(formatHour(nine, "Asia/Kolkata", "en-GB").period, "")
  assert.match(zoneLabel(nine, "America/New_York", "en-US"), /^EST$/)
})

test("ranges, durations and deltas read the way the drag readout shows them", () => {
  const start = Date.UTC(2026, 11, 3, 20)
  const end = start + 90 * 60_000
  assert.match(formatRange(start, end, "America/New_York", "en-US"), /^3:00\s?\u2013\s?4:30\sPM$/)
  assert.match(formatRange(start, end, "America/New_York", "en-US", "locale", true), /^Thu/)
  assert.equal(formatDuration(90 * 60_000, "en-US"), "1 h 30 min")
  assert.equal(formatDuration(45 * 60_000, "en-US"), "45 min")
  assert.equal(formatDuration(2 * 60 * 60_000, "en-US"), "2 h")
  assert.equal(formatDuration(1440 * 60_000, "en-US"), "1 day")
  assert.equal(formatDuration(1500 * 60_000, "en-US"), "1 day 1 h")
  assert.equal(formatDelta(-1530 * 60_000, "en-US"), "\u22121 day 1 h 30 min")
  assert.equal(formatDelta(30 * 60_000, "en-US"), "+30 min")
  assert.equal(formatDelta(-75 * 60_000, "en-US"), "\u22121 h 15 min")
  assert.equal(formatDelta(0, "en-US"), "")
  assert.match(formatDuration(90 * 60_000, "de-DE"), /1 Std\.? 30 Min\./)
})
