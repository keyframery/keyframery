import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import test from "node:test"
import ts from "typescript"

const require = createRequire(import.meta.url)
const localModules = new Map()

function loadCalendarModule(name) {
  if (localModules.has(name)) return localModules.get(name).exports
  const module = { exports: {} }
  localModules.set(name, module)
  const file = new URL(`../../src/components/core/${name}.ts`, import.meta.url)
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const localRequire = (specifier) => specifier.startsWith("@/components/core/")
    ? loadCalendarModule(specifier.split("/").at(-1))
    : require(specifier)
  new Function("require", "module", "exports", outputText)(localRequire, module, module.exports)
  return module.exports
}

const {
  applyMutation, calendarSettings, clampDate, dateList, displayDates, entryLabel, eventCalendar,
  isDateAvailable, moveTiming, rangeOf, shiftCivil, validateMutation,
} = loadCalendarModule("event-calendar")

const date = "2026-12-03"
const visit = {
  id: "visit-rao", title: "Consultation with Dr. Rao", allDay: false, calendarId: "clinic",
  start: "2026-12-03T09:30:00.000Z", end: "2026-12-03T10:00:00.000Z", timeZone: "Asia/Kolkata",
  occurrence: { seriesId: "consultations", recurrenceId: "week-49", originalStart: "2026-12-03T09:30:00.000Z" },
  description: "Private medication note",
}
const maintenance = {
  id: "maintenance", title: "Imaging maintenance", allDay: true, calendarId: "operations",
  start: "2026-12-03", end: "2026-12-05",
}
const settings = { defaultDate: date, locale: "en-GB", timeZone: "Asia/Kolkata", weekStartsOn: 1 }

function calendar(t, options = {}) {
  const instance = eventCalendar({ id: "test-calendar", ...settings, ...options })
  t.after(() => instance.destroy())
  return instance
}

test("calendar settings resolve locale, bounds and valid snap configuration", () => {
  assert.deepEqual(calendarSettings({ snapMinutes: 7, defaultDurationMinutes: 4 }, "en-US-u-fw-mon"), {
    locale: "en-US-u-fw-mon", timeZone: "UTC", weekStartsOn: 1,
    snapMinutes: 15, duration: 15, agendaDays: 7,
  })
  assert.deepEqual(calendarSettings({ locale: "en-GB", weekStartsOn: 3, snapMinutes: 5, agendaDays: 10.9 }, "en-US"), {
    locale: "en-GB", timeZone: "UTC", weekStartsOn: 3,
    snapMinutes: 5, duration: 30, agendaDays: 10,
  })
  const bounds = { minDate: date, maxDate: "2026-12-07" }
  assert.equal(clampDate("2026-12-01", bounds), date)
  assert.equal(clampDate("2026-12-08", bounds), bounds.maxDate)
  assert.equal(isDateAvailable(bounds.maxDate, bounds), true)
  assert.equal(isDateAvailable("2026-12-08", bounds), false)
})

test("compact Week changes the display range without narrowing the feed", () => {
  const ranges = rangeOf(date, "week", true, settings, "en-US")
  assert.deepEqual(ranges, {
    visibleRange: { start: date, end: "2026-12-04" },
    fetchRange: { start: "2026-11-30", end: "2026-12-07" },
    view: "week", timeZone: "Asia/Kolkata",
  })
  assert.deepEqual(dateList(ranges.visibleRange), [date])
  assert.equal(dateList({ start: "", end: "" }).length, 0)
  assert.deepEqual(displayDates({ ...ranges, compact: true, options: { ...settings, showWeekends: false }, inheritedLocale: "en-US" }), [date])
  assert.deepEqual(displayDates({ ...ranges, compact: false, options: { ...settings, showWeekends: false }, inheritedLocale: "en-US" }, ranges.fetchRange),
    ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"])
})

test("navigation retains coherent range, handles no-op and rejected dates, and cancels controlled changes", (t) => {
  const instance = calendar(t, { availableViews: ["week", "day"], maxDate: "2026-12-06" })
  assert.equal(instance.api.setView("year").accepted, false)
  assert.equal(instance.api.setDate("2026-02-29").accepted, false)
  assert.equal(instance.api.next().accepted, true)
  assert.equal(instance.get().date, "2026-12-06")
  assert.equal(instance.get().direction, "forward")
  const sequence = instance.get().sequence
  assert.equal(instance.api.next().accepted, true)
  assert.equal(instance.get().sequence, sequence)
  assert.equal(instance.api.setView("day").accepted, true)
  assert.deepEqual(instance.get().visibleRange, { start: "2026-12-06", end: "2026-12-07" })
  assert.equal(instance.get().direction, "view")

  const calls = []
  const options = { id: "controlled-date", ...settings, date, onDateChange(next, details) {
    calls.push([next, details.reason])
    if (next === "2026-12-05") details.cancel()
  } }
  const controlled = eventCalendar(options)
  t.after(() => controlled.destroy())
  assert.equal(controlled.api.goTo("2026-12-05").accepted, false)
  assert.equal(controlled.api.goTo("2026-12-04").accepted, true)
  assert.equal(controlled.get().date, date)
  controlled.setOptions({ ...options, date: "2026-12-04" })
  assert.equal(controlled.get().date, "2026-12-04")
  assert.deepEqual(calls, [["2026-12-05", "imperative"], ["2026-12-04", "imperative"]])
})

test("moving preserves elapsed duration, civil span and recurrence identity", () => {
  const moved = moveTiming(visit, "2026-12-04T15:00:00+05:30")
  assert.equal(moved.start, "2026-12-04T09:30:00.000Z")
  assert.equal(moved.end, "2026-12-04T10:00:00.000Z")
  assert.deepEqual(moved.occurrence, visit.occurrence)
  assert.equal(moveTiming(maintenance, "2026-12-31").end, "2027-01-02")
  assert.equal(moveTiming(visit, "2026-12-04T15:00"), null)
  assert.equal(moveTiming(maintenance, "2026-12-31", "2026-12-30"), null)
})

test("civil shifts keep the original clock across DST and reject a nonexistent time", () => {
  const beforeGap = { ...visit, start: "2026-03-07T07:15:00.000Z", end: "2026-03-07T07:45:00.000Z" }
  assert.equal(shiftCivil(beforeGap, 1, "America/New_York"), null)
  const beforeClockChange = { ...visit, start: "2026-03-07T09:15:00.000Z", end: "2026-03-07T09:45:00.000Z" }
  assert.equal(shiftCivil(beforeClockChange, 1, "America/New_York").start, "2026-03-08T08:15:00.000Z")
  assert.equal(shiftCivil(maintenance, 1, "UTC", "end").start, maintenance.start)
  assert.equal(shiftCivil(maintenance, 1, "UTC", "end").end, "2026-12-06")
})

test("mutation policy uses the full ledger and exact exclusive date limits", () => {
  const events = [visit, maintenance]
  const collision = { ...visit, id: "visit-conflict" }
  const change = { kind: "create", id: collision.id, after: collision }
  assert.equal(validateMutation(change, events, { allowOverlap: false, eventFilter: () => false }, "preview").accepted, false)
  assert.equal(validateMutation({ ...change, after: { ...collision, calendarId: "operations" } }, events, { allowOverlap: false }, "preview").accepted, true)
  assert.equal(validateMutation({ ...change, after: { ...collision, start: visit.end, end: "2026-12-03T10:30:00.000Z" } }, events,
    { allowOverlap: false, maxDate: date }, "commit").accepted, true)
  assert.equal(validateMutation(change, events, { minDate: "2026-12-04" }, "commit").accepted, false)
  assert.equal(validateMutation(change, events, { canEditEvent: (kind) => kind !== "create" }, "commit").accepted, false)
  assert.deepEqual(validateMutation(change, events, {
    validate(_mutation, context) {
      assert.equal(context.phase, "commit")
      assert.equal(context.events, events)
      return { message: "Room unavailable." }
    },
  }, "commit"), { accepted: false, message: "Room unavailable." })
})

test("mutations leave unrelated records and the original ledger intact", () => {
  const events = [visit, maintenance]
  const after = { ...visit, title: "Updated consultation" }
  assert.deepEqual(applyMutation(events, { kind: "update", id: visit.id, before: visit, after }), [after, maintenance])
  assert.deepEqual(applyMutation(events, { kind: "remove", id: visit.id, before: visit }), [maintenance])
  assert.deepEqual(applyMutation([], { kind: "create", id: visit.id, after: visit }), [visit])
  assert.deepEqual(events, [visit, maintenance])
  assert.match(entryLabel(visit, "Asia/Kolkata", "en-GB", "h23"), /Thursday, 3 December 2026, 15:00 GMT\+5:30.*Consultation with Dr\. Rao/)
  assert.match(entryLabel(maintenance, "Asia/Kolkata", "en-GB"), /All day · Imaging maintenance/)
})

test("the controlled event ledger reports one typed mutation and honors cancellation", (t) => {
  const events = [visit, maintenance]
  const requests = []
  const options = { id: "controlled-events", ...settings, events, onEventsChange(next, details) {
    requests.push({ next, mutation: details.mutation, reason: details.reason })
    if (details.mutation.kind === "resize") details.cancel()
  } }
  const instance = eventCalendar(options)
  t.after(() => instance.destroy())
  assert.equal(instance.api.moveEvent(visit.id, "2026-12-04T15:00:00+05:30").accepted, true)
  assert.equal(instance.get().events, events)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].reason, "imperative")
  assert.equal(requests[0].mutation.kind, "move")
  assert.equal(requests[0].mutation.before, visit)
  instance.setOptions({ ...options, events: requests[0].next })
  assert.equal(instance.get().events, requests[0].next)
  assert.equal(instance.api.resizeEvent(visit.id, { end: "2026-12-04T16:00:00+05:30" }).accepted, false)
  assert.equal(instance.get().events, requests[0].next)
  assert.equal(requests.length, 2)
})

test("agent discovery excludes filtered, private-label and out-of-range occurrences", (t) => {
  const instance = calendar(t, {
    defaultEvents: [visit, maintenance, { ...visit, id: "private-note" }, { ...visit, id: "future", start: "2026-12-17T09:30:00Z", end: "2026-12-17T10:00:00Z" }],
    agentEventLabel: (event) => event.id === "private-note" ? null : event.title,
    defaultVisibleCalendarIds: ["clinic"],
  })
  assert.deepEqual(instance.api.visibleAgentItems(), [{ value: visit.id, label: visit.title }])
  for (const id of [maintenance.id, "private-note", "future", "unknown"]) {
    assert.equal(instance.api.selectEvent(id).accepted, false)
    assert.equal(instance.api.moveEvent(id, "2026-12-04T15:00:00+05:30").accepted, false)
  }
})

test("remove requests wait for confirmation and reject a changed record", (t) => {
  const events = [visit, maintenance]
  const instance = calendar(t, { events })
  assert.equal(instance.api.confirmRemove({ reason: "remove-confirm" }).accepted, false)
  assert.equal(instance.api.removeEvent(visit.id).accepted, true)
  assert.equal(instance.get().events, events)
  const changed = { ...visit, title: "Moved by another user", version: "2" }
  instance.setOptions({ id: "test-calendar", ...settings, events: [changed, maintenance] })
  assert.equal(instance.api.confirmRemove({ reason: "remove-confirm" }).accepted, false)
  assert.equal(instance.get().events[0], changed)

  const local = calendar(t, { defaultEvents: events })
  assert.equal(local.api.removeEvent(visit.id).accepted, true)
  assert.equal(local.api.confirmRemove({ reason: "remove-confirm" }).accepted, true)
  assert.deepEqual(local.get().events, [maintenance])
  assert.equal(local.api.confirmRemove({ reason: "remove-confirm" }).accepted, false)
})

test("M11 and M16 render the current controlled feed and predicate", (t) => {
  const { calendarModel } = loadCalendarModule("event-calendar")
  const optimistic = { ...visit, title: "Moved consultation" }
  const instance = calendar(t, { events: [optimistic, maintenance] })
  const stale = instance.get()
  const rendered = calendarModel({
    ...stale,
    events: [visit, maintenance],
    options: { ...stale.options, eventFilter: (event) => event.calendarId === "clinic" },
  })
  const titles = rendered.rows.flatMap((row) => row.cells.flatMap((cell) => cell.cards.map((card) => card.event.title)))
  assert.deepEqual(titles, [visit.title])
})
