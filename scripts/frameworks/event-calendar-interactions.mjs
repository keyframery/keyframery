#!/usr/bin/env node
/* Shared proof for Event Calendar. The React lab supplies the demo, and the React
   bench and Vue/Svelte test apps supply the matching named examples.
   Usage: node scripts/frameworks/event-calendar-interactions.mjs [--framework=react,vue,svelte]
          [--case=M01,M08] [--browser=chromium,firefox,webkit] [--smoke]
   Fresh installs can set KF_CALENDAR_<FRAMEWORK>_URL; use {example} for named examples.
   Servers must already be running on the assigned ports. */
import assert from "node:assert/strict"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { cpus } from "node:os"
import { join } from "node:path"
import { chromium, firefox, webkit } from "playwright-core"

const args = process.argv.slice(2)
const option = (name, fallback) => args.find((arg) => arg.startsWith("--" + name + "="))?.split("=")[1] ?? fallback
const output = option("output", "/private/tmp/claude-501/kf-event-calendar-scratch/proof")
const frameworks = option("framework", "react,vue,svelte").split(",")
const browsers = option("browser", "chromium,firefox,webkit").split(",")
const selected = option("case", "").split(",").filter(Boolean)
const smoke = args.includes("--smoke")
const timeout = Number(option("timeout", "15000"))
const launchTimeout = Number(option("load-timeout", "60000"))
const lab = args.includes("--lab")
const notes = []
const results = []
const comparisons = new Map()
const examples = {
  week: "01-week",
  month: "02-month",
  edits: "03-drag-and-keyboard",
  rollback: "04-controlled",
  zones: "05-time-zones",
  recurrence: "06-recurrence-and-filters",
  agent: "07-agent",
  dense: "08-dense-week",
}

const slot = (part = "") => '[data-slot="event-calendar' + (part ? "-" + part : "") + '"]'
const calendar = (page) => page.locator(slot()).first()
const part = (page, name) => calendar(page).locator(slot(name))
const roots = { react: "KF_REACT_BENCH_PORT", vue: "KF_VUE_TEST_PORT", svelte: "KF_SVELTE_TEST_PORT" }
const ports = { react: 4742, vue: 4747, svelte: 4745 }
const button = (page, name) => page.getByRole("button", { name, exact: true })
const event = (page, id) => page.locator(slot("event") + '[data-event-id="' + id + '"]').first()
const cell = (page, date, label) => part(page, "cell").and(page.locator('[data-date="' + date + '"]')).and(page.getByRole("gridcell", { name: label })).first()
/* The views switch on a segmented control (a Select when compact); older ports use a native select. */
async function view(page, name) {
  const label = name[0].toUpperCase() + name.slice(1)
  const segmented = part(page, "view-trigger").getByRole("radio", { name: label, exact: true })
  if (await segmented.isVisible()) return segmented.click()
  const field = page.getByRole("combobox", { name: "Calendar view", exact: true }).first()
  if (await field.evaluate((el) => el instanceof HTMLSelectElement)) return field.selectOption(name)
  return choose(page, field, label)
}
/* Picks an option in a native select or a Keyframery Select. */
async function choose(page, field, label, value = label) {
  if (await field.evaluate((el) => el instanceof HTMLSelectElement)) return field.selectOption(value)
  await field.click()
  /* On small touch screens the list is a bottom sheet that slides in, and Playwright's scroll-into-view
     step dismisses it. Wait for the sheet to settle, then press the option where it sits, as a finger would. */
  const option = page.getByRole("option", { name: label, exact: true })
  if (!(await option.evaluate((el) => el.closest("[data-presentation=sheet]")))) return option.click()
  const sheet = page.getByRole("listbox", { name: await field.getAttribute("aria-label") ?? undefined }).last()
  const height = page.viewportSize()?.height ?? Infinity
  for (let tries = 0, last = null; tries < 40; tries++) {
    const box = await sheet.boundingBox()
    if (box && last && box.y === last.y && box.y >= 0 && box.y + box.height <= height + 1) break
    last = box
    await page.waitForTimeout(80)
  }
  const box = await option.boundingBox()
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
}
/* An event action: a button, or an item in the details "More actions" menu. */
async function action(page, name) {
  const direct = button(page, name)
  if (await direct.count()) return direct
  await page.getByRole("button", { name: /^More actions/ }).last().click()
  return page.getByRole("menuitem", { name, exact: true })
}
/* The removal confirmation's destructive key: "Delete event", or "Confirm event removal" in older ports. */
const confirmRemoval = (page) => page.getByRole("alertdialog").getByRole("button", { name: /^(Delete event|Confirm event removal)$/ })
const editButton = (page) => page.getByRole("button", { name: /^Edit( time)?$/ })
/* Sets an editor endpoint ("2026-12-03T07:00"): a datetime field, or a date picker and a time input. */
async function setEndpoint(page, name, value) {
  const native = page.locator('input[name="' + name + '"]:not([type="hidden"])')
  if (await native.count()) return native.fill(value)
  const label = name === "start" ? "Starts" : "Ends"
  const [hour24, minute] = value.slice(11, 16).split(":").map(Number)
  const time = page.locator('[aria-label="' + label + ' time"]').first()
  const segment = (type) => time.locator('[data-slot="time-input-segment"][data-type="' + type + '"]')
  const twelve = await segment("dayPeriod").count()
  await segment("hour").click()
  await page.keyboard.type(String(twelve ? (hour24 % 12 || 12) : hour24).padStart(2, "0"))
  await segment("minute").click()
  await page.keyboard.type(String(minute).padStart(2, "0"))
  if (twelve) {
    await segment("dayPeriod").click()
    await page.keyboard.type(hour24 < 12 ? "A" : "P")
  }
  await page.waitForFunction(({ name, value }) => document.querySelector('input[name="' + name + '"]')?.value === value, { name, value })
}
const dialog = (page, name) => page.getByRole("dialog", { name }).last()
const changes = (page) => page.evaluate(() => window.__kfCalendarProof?.changes ?? [])
const track = (framework, key, value) => {
  const existing = comparisons.get(key)
  if (existing) assert.deepEqual(value, existing.value, key + " differs from " + existing.framework)
  else comparisons.set(key, { framework, value })
}

function url(framework, example, { theme = "light", motion = "subtle", demo = false } = {}) {
  const configured = process.env["KF_CALENDAR_" + framework.toUpperCase() + "_URL"]
  if (configured) return configured.replace("{example}", example)
  const useLab = (demo || lab && example === examples.week) && framework === "react"
  const port = useLab ? process.env.KF_LAB_PORT ?? 4741 : process.env[roots[framework]] ?? ports[framework]
  return "http://127.0.0.1:" + port + "/?theme=" + theme + "&motion=" + motion + "&play=off&proof=1#/event-calendar" + (useLab ? "" : "/" + example)
}

async function loaded(page, framework, example, settings) {
  const destination = url(framework, example, settings)
  if (page.url() === destination) await page.reload({ waitUntil: "commit", timeout: launchTimeout })
  else await page.goto(destination, { waitUntil: "commit", timeout: launchTimeout })
  await page.evaluate(({ theme, motion, rtl }) => {
    document.documentElement.classList.toggle("dark", theme === "dark")
    document.documentElement.dataset.motion = motion
    document.documentElement.dir = rtl ? "rtl" : "ltr"
    const sheet = document.createElement("style")
    sheet.textContent = "[data-bench-stage]{padding:24px 12px}[data-bench-example^='event-calendar/']{width:min(100%,1204px)}"
    document.head.append(sheet)
  }, { theme: "light", motion: "subtle", ...settings })
  await calendar(page).waitFor({ state: "visible", timeout: launchTimeout })
  await page.waitForFunction((selector) => {
    const element = document.querySelector(selector)
    return element?.getAttribute("data-date") && (element.getBoundingClientRect().width < 660) === element.hasAttribute("data-compact")
  }, slot())
}

async function attr(locator, name, expected) {
  await locator.page().waitForFunction(({ selector, name, expected }) => document.querySelector(selector)?.getAttribute(name) === expected,
    { selector: await locator.evaluate((el) => "[data-slot=" + CSS.escape(el.dataset.slot) + "]"), name, expected })
}

async function picture(page, title, selector) {
  const filename = join(output, title + ".png")
  if (selector) await selector.screenshot({ path: filename, animations: "disabled" })
  else await page.screenshot({ path: filename, animations: "disabled" })
  return filename
}

async function enterEditor(page, id) {
  await event(page, id).click()
  await clickAndWait(editButton(page), dialog(page, "Edit event"))
}

async function clickAndWait(trigger, target) {
  try {
    await trigger.click()
  } catch (error) {
    // On a loaded machine, the browser can apply the click before Playwright
    // receives its completion message. Require the resulting view in that case.
    if (error.name !== "TimeoutError" || !await target.isVisible()) throw error
  }
  await target.waitFor({ state: "visible" })
}

async function fillTitle(page, title) {
  await page.getByRole("textbox", { name: "Title", exact: true }).fill(title)
  await button(page, "Save event").click()
}

async function drag(page, from, to, { cancel = false, during, hold } = {}) {
  await from.scrollIntoViewIfNeeded()
  const first = await from.boundingBox()
  const last = await to.boundingBox()
  assert.ok(first && last, "Drag endpoints require laid-out elements")
  const x = first.x + first.width / 2
  const y = first.y + first.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, { steps: 8 })
    if (during) await during()
    if (hold) await hold()
    if (cancel) await page.keyboard.press("Escape")
  } finally {
    await page.mouse.up()
  }
}

let patternBundle
async function checkPattern(page, target, pattern) {
  if (!patternBundle) {
    const require = createRequire(import.meta.resolve("vite"))
    const { build } = require("esbuild")
    const result = await build({
      stdin: { contents: 'export {checkPattern} from "@ui-sdk/core/testing"', resolveDir: process.cwd(), loader: "js" },
      bundle: true, format: "iife", globalName: "__kfCalendarPatterns", platform: "browser",
      treeShaking: true, write: false,
    })
    patternBundle = result.outputFiles[0].text
  }
  await page.addScriptTag({ content: patternBundle })
  await target.evaluate((element, pattern) => window.__kfCalendarPatterns.checkPattern(element, pattern), pattern)
}

const cases = [
  ["M01", "Week, day, month and agenda", examples.week, async ({ page, framework }) => {
    const root = calendar(page)
    assert.equal(await root.getAttribute("data-view"), "week")
    assert.equal(await page.getByRole("grid").count(), 1)
    assert.equal(await part(page, "column-header").count(), 7)
    const tabStops = await part(page, "cell").and(page.locator('[tabindex="0"]')).count()
    assert.equal(tabStops, 1)
    await view(page, "day")
    await attr(root, "data-view", "day")
    assert.equal(await part(page, "column-header").count(), 1)
    await view(page, "month")
    await attr(root, "data-view", "month")
    assert.equal(await part(page, "column-header").count(), 7)
    await view(page, "agenda")
    await attr(root, "data-view", "agenda")
    assert.equal(await page.getByRole("grid").count(), 0)
    assert.equal(await part(page, "agenda-group").count(), 7)
    track(framework, "M01 agenda date order", await part(page, "agenda-group").evaluateAll((groups) => groups.map((group) => group.getAttribute("aria-label"))))
  }],
  ["M02", "Navigation, date picker and drill-down", examples.week, async ({ page }) => {
    const root = calendar(page)
    await part(page, "next").click()
    await attr(root, "data-date", "2026-12-10")
    assert.equal(await part(page, "next").evaluate((el) => el === document.activeElement), true)
    await part(page, "previous").click()
    await attr(root, "data-date", "2026-12-03")
    await part(page, "date-trigger").click()
    const picker = dialog(page, "Go to date")
    await picker.waitFor({ state: "visible" })
    const date = picker.locator('[data-slot="calendar-day"]').filter({ hasText: /^10$/ }).first()
    await date.click()
    await attr(root, "data-date", "2026-12-10")
    await part(page, "today").click()
    await attr(root, "data-date", "2026-12-03")
    await view(page, "month")
    await part(page, "date-button").and(page.locator('[data-date="2026-12-04"]')).click()
    await attr(root, "data-view", "day")
    await attr(root, "data-date", "2026-12-04")
  }],
  ["M03", "All-day and cross-week spanning segments", examples.month, async ({ page }) => {
    const proof = part(page, "event").and(page.locator('[data-event-id="milestone-2"]'))
    assert.equal(await proof.count(), 2, "Print proofs must paint one segment per week")
    const owners = await proof.evaluateAll((elements) => elements.map((el) => el.closest('[role="gridcell"]')?.dataset.date))
    assert.deepEqual(owners, ["2026-12-11", "2026-12-14"])
    await proof.first().click()
    await dialog(page, "Print proofs").waitFor({ state: "visible" })
    await page.keyboard.press("Escape")
    await view(page, "week")
    await event(page, "milestone-2").waitFor({ state: "visible" })
    assert.equal(await event(page, "milestone-2").evaluate((el) => el.closest("[data-all-day-row]") !== null), true)
  }],
  ["M04", "Collision columns and month overflow", examples.week, async ({ page, framework, prefix }) => {
    const left = await event(page, "visit-rao-1203").boundingBox()
    const right = await event(page, "intake-review").boundingBox()
    assert.ok(left && right)
    assert.ok(left.x + left.width <= right.x || right.x + right.width <= left.x, "Intersecting time ranges need separate visual columns")
    await loaded(page, framework, examples.month)
    const trigger = part(page, "more").and(page.getByRole("button", { name: "Show 3 more events on 2026-12-10" }))
    await trigger.click()
    const list = page.locator(slot("overflow"))
    await list.waitFor({ state: "visible" })
    assert.equal(await list.locator(slot("event")).count(), 3)
    await picture(page, prefix + "-month-overflow")
    await checkPattern(page, dialog(page, "Events on 2026-12-10"), "dialog")
  }],
  ["M05", "Create, edit and confirm deletion", examples.week, async ({ page, prefix }) => {
    await button(page, "New event").click()
    await dialog(page, "New event").waitFor({ state: "visible" })
    await fillTitle(page, "Imaging consult")
    const created = part(page, "event").filter({ hasText: "Imaging consult" }).first()
    await created.waitFor({ state: "visible" })
    const createdId = await created.getAttribute("data-event-id")
    assert.ok(createdId)
    await enterEditor(page, createdId)
    await fillTitle(page, "Diagnostic imaging consult")
    const renamed = part(page, "event").filter({ hasText: "Diagnostic imaging consult" }).first()
    await renamed.click()
    /* The details beside the event are a dialog named by the event's title. */
    const details = dialog(page, "Diagnostic imaging consult")
    await details.waitFor({ state: "visible" })
    /* Focus moves into the details a frame after they show. */
    await page.waitForFunction((element) => element.contains(document.activeElement), await details.elementHandle())
    await checkPattern(page, details, "dialog")
    if (!await details.isVisible()) await clickAndWait(renamed, details)
    const confirm = page.getByRole("alertdialog")
    await clickAndWait(await action(page, "Delete"), confirm)
    await picture(page, prefix + "-delete")
    await checkPattern(page, confirm, "alertdialog")
    if (!await confirm.isVisible()) {
      await renamed.click()
      await (await action(page, "Delete")).click()
    }
    await confirmRemoval(page).click()
    await renamed.waitFor({ state: "detached" })
    /* "Event deleted" offers it back: Undo restores the same record. */
    await clickAndWait(page.getByRole("button", { name: "Undo", exact: true }), renamed)
    assert.equal(await renamed.getAttribute("data-event-id"), createdId)
  }],
  ["M06", "Pointer draft, move, resize both edges and cancel", examples.edits, async ({ page, prefix }) => {
    const empty = (hour) => cell(page, "2026-12-03", new RegExp(hour + "[:.]00.*AM", "i"))
    const first = empty("10")
    const last = empty("11")
    await drag(page, last, first, { during: async () => {
      await part(page, "preview").or(page.locator(slot("ghost"))).first().waitFor({ state: "visible" })
      await picture(page, prefix + "-drag")
    } })
    await dialog(page, "New event").waitFor({ state: "visible" })
    const start = page.locator('input[name="start"]')
    const end = page.locator('input[name="end"]')
    assert.match(await start.inputValue(), /^2026-12-03T10:00/)
    assert.match(await end.inputValue(), /^2026-12-03T11:15/)
    await fillTitle(page, "Auditory consult")
    const visit = part(page, "event").filter({ hasText: "Auditory consult" }).first()
    await visit.waitFor({ state: "visible" })
    const old = await visit.getAttribute("aria-label")
    await drag(page, visit, empty("11"), { cancel: true })
    assert.equal(await visit.getAttribute("aria-label"), old)
    await drag(page, visit, cell(page, "2026-12-03", /\b2:30.*PM/i))
    assert.notEqual(await visit.getAttribute("aria-label"), old)
    for (const [edge, time] of [["start", /\b1:30.*PM/i], ["end", /\b4:00.*PM/i]]) {
      const beforeResize = await visit.getAttribute("aria-label")
      const partName = "resize-" + edge
      const grip = visit.locator("..").locator(slot(partName)).first()
      await drag(page, grip, cell(page, "2026-12-03", time))
      assert.notEqual(await visit.getAttribute("aria-label"), beforeResize, "Resizing the " + edge + " should update the interval")
    }
  }],
  ["M07", "Keyboard ranges and cell action mode", examples.edits, async ({ page }) => {
    const first = cell(page, "2026-12-03", /10:00.*AM/i)
    const targetRow = Number((await first.getAttribute("data-calendar-coordinate")).split(":")[0])
    const focusedCell = () => page.evaluate(() => document.activeElement?.getAttribute("data-calendar-coordinate"))
    let coordinate = await focusedCell()
    for (let count = 0; !coordinate && count < 20; count++) {
      await page.keyboard.press("Tab")
      coordinate = await focusedCell()
    }
    assert.ok(coordinate, "Tab should enter the calendar at its roving grid stop")
    let row = Number(coordinate.split(":")[0])
    for (let count = 0; row !== targetRow && count < 15; count++) {
      const key = row + 12 <= targetRow ? "PageDown" : row < targetRow ? "ArrowDown" : "ArrowUp"
      await page.keyboard.press(key)
      row = Number((await focusedCell())?.split(":")[0])
    }
    assert.equal(row, targetRow, "Keyboard paging should reach the requested time")
    await page.keyboard.press("Shift+ArrowDown")
    await page.keyboard.press("Enter")
    await dialog(page, "New event").waitFor({ state: "visible" })
    assert.match(await page.locator('input[name="start"]').inputValue(), /^2026-12-03T10:00/)
    assert.match(await page.locator('input[name="end"]').inputValue(), /^2026-12-03T10:30/)
    await fillTitle(page, "Keyboard consult")
    const saved = part(page, "event").filter({ hasText: "Keyboard consult" }).first()
    await saved.waitFor({ state: "visible" })
    await first.focus()
    await page.keyboard.press("F2")
    assert.equal(await saved.evaluate((el) => el === document.activeElement), true)
    await page.keyboard.press("Enter")
    await button(page, "Move").press("Enter")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Escape")
    assert.match(await saved.getAttribute("aria-label") ?? "", /10:00/)
  }],
  ["M08", "DST repeat, source zone and all-day dates", examples.zones, async ({ page, framework }) => {
    const before = await event(page, "first-rounds").getAttribute("aria-label")
    const after = await event(page, "second-rounds").getAttribute("aria-label")
    assert.match(before ?? "", /01:15.*GMT-4/)
    assert.match(after ?? "", /01:15.*GMT-5/)
    assert.notEqual(await event(page, "first-rounds").evaluate((el) => el.closest('[role="gridcell"]')?.dataset.calendarCoordinate),
      await event(page, "second-rounds").evaluate((el) => el.closest('[role="gridcell"]')?.dataset.calendarCoordinate))
    const original = await event(page, "night-shift").evaluate((el) => el.closest('[role="gridcell"]')?.dataset.date)
    await choose(page, page.getByRole("combobox", { name: "Display zone" }), "Kolkata", "Asia/Kolkata")
    await attr(calendar(page), "data-zone", "Asia/Kolkata")
    assert.equal(await event(page, "night-shift").evaluate((el) => el.closest('[role="gridcell"]')?.dataset.date), original)
    const converted = await event(page, "first-rounds").getAttribute("aria-label")
    assert.match(converted ?? "", /10:45/)
    track(framework, "M08 projected time labels", { before, after, converted })
  }],
  ["M09", "Calendar visibility and category colors", examples.week, async ({ page }) => {
    await part(page, "filters-trigger").click()
    const toggle = page.getByRole("checkbox", { name: "Patient care" })
    await toggle.uncheck()
    await event(page, "visit-rao-1203").waitFor({ state: "detached" })
    await event(page, "vaccination-week").waitFor({ state: "visible" })
    await toggle.check()
    await page.keyboard.press("Escape")
    const consult = await event(page, "visit-rao-1203").evaluate((el) => getComputedStyle(el).backgroundColor)
    const review = await event(page, "intake-review").evaluate((el) => getComputedStyle(el).backgroundColor)
    assert.notEqual(consult, review)
  }],
  ["M10", "Stable recurrence exceptions and edit series hook", examples.recurrence, async ({ page }) => {
    await event(page, "rounds-2026-11-26").click()
    assert.equal(await editButton(page).count(), 0)
    await button(page, "Close event details").click()
    await enterEditor(page, "rounds-2026-12-03")
    await fillTitle(page, "Clinic rounds exception")
    assert.match(await event(page, "rounds-2026-12-03").getAttribute("aria-label") ?? "", /Clinic rounds exception/)
    for (const day of ["2026-11-26", "2026-12-10"])
      assert.match(await event(page, "rounds-" + day).getAttribute("aria-label") ?? "", /Weekly care rounds/)
    await event(page, "rounds-2026-12-03").click()
    await (await action(page, "Edit series")).click()
    await dialog(page, "Weekly care rounds").waitFor({ state: "visible" })
  }],
  ["M11", "Policy, pending save, scoped rollback and retry", examples.rollback, async ({ page, framework }) => {
    const original = await event(page, "visit-rao-1203").getAttribute("aria-label")
    await enterEditor(page, "visit-rao-1203")
    await page.evaluate(() => {
      const calendar = document.querySelector('[data-slot="event-calendar"]')
      const selector = '[data-slot="event-calendar-event"][data-event-id="visit-rao-1203"]'
      const pending = { count: 0 }
      const observer = new MutationObserver((records) => {
        if (calendar.querySelector(selector)?.getAttribute("data-status") === "pending" ||
          records.some(({ target, attributeName, oldValue }) => target.matches?.(selector) && attributeName === "data-status" && oldValue === "pending")) {
          pending.count++
        }
      })
      observer.observe(calendar, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-status"] })
      window.__kfCalendarPending = pending
    })
    await page.getByRole("textbox", { name: "Title", exact: true }).fill("Clinic imaging follow-up")
    const retry = button(page, "Retry save")
    await clickAndWait(button(page, "Save event"), retry)
    const record = event(page, "visit-rao-1203")
    await page.waitForFunction(() => window.__kfCalendarPending.count > 0)
    await page.waitForFunction((label) => document.querySelector('[data-slot="event-calendar-event"][data-event-id="visit-rao-1203"]')?.getAttribute("aria-label") === label, original)
    const priorPending = await page.evaluate(() => window.__kfCalendarPending.count)
    await clickAndWait(retry, record.filter({ hasText: "Clinic imaging follow-up" }))
    await page.waitForFunction((count) => window.__kfCalendarPending.count > count, priorPending)
    await record.and(page.locator(':not([data-status])')).waitFor({ state: "visible" })
    assert.match(await record.getAttribute("aria-label") ?? "", /Clinic imaging follow-up/)
    await loaded(page, framework, examples.edits)
    await enterEditor(page, "hearing")
    await setEndpoint(page, "start", "2026-12-03T07:00")
    await setEndpoint(page, "end", "2026-12-03T08:00")
    await clickAndWait(button(page, "Save event"), page.getByRole("alert").filter({ hasText: "Appointments must be within" }))
  }],
  ["M12", "Dense week and live frame sampling", examples.dense, async ({ page, framework }) => {
    assert.equal(await part(page, "column-header").count(), 7)
    assert.ok(await part(page, "event").count() > 100)
    assert.ok(await part(page, "more").count() > 0)
    const moved = event(page, "visit-0")
    const proof = []
    notes.push({ framework, case: "M12", cpu: cpus()[0]?.model, viewport: "1280 × 900", warmups: smoke ? 0 : 5, samples: proof })
    for (let pass = 0; pass < (smoke ? 1 : 10); pass++) {
      if (pass) await loaded(page, framework, examples.dense)
      const owner = await moved.evaluate((el) => el.closest('[role="gridcell"]')?.dataset.calendarCoordinate)
      assert.ok(owner)
      const [row, col] = owner.split(":").map(Number)
      const target = part(page, "cell").and(page.locator('[data-calendar-coordinate="' + (row + 3) + ":" + col + '"]'))
      const measure = pass >= 5 || smoke
      const beforeMove = await moved.getAttribute("aria-label")
      const move = await measureDrag(page, moved, target, measure)
      const moveCommitted = (await moved.getAttribute("aria-label")) !== beforeMove
      const sample = { move, moveCommitted }
      if (measure) proof.push(sample)
      assert.ok(moveCommitted, "The timed move should update the appointment")
      const grip = moved.locator("..").locator(slot("resize-end")).first()
      const resizeTarget = part(page, "cell").and(page.locator('[data-calendar-coordinate="' + (row + 9) + ":" + col + '"]'))
      const beforeResize = await moved.getAttribute("aria-label")
      const resize = await measureDrag(page, grip, resizeTarget, measure)
      sample.resize = resize
      sample.resizeCommitted = (await moved.getAttribute("aria-label")) !== beforeResize
      assert.ok(sample.resizeCommitted, "Resizing the timed edge should update the appointment")
    }
    const missed = proof.flatMap(({ move, resize }, index) => [
      ["move", move], ["resize", resize],
    ].flatMap(([gesture, sample]) => {
      if (!sample) return []
      const outcomes = [
        ["median frame time", sample.medianMs, 16.7],
        ["p95 frame time", sample.p95Ms, 25],
        ["release-to-second-frame time", sample.releaseToSecondFrameMs, 50],
      ]
      const prefix = gesture + " sample " + (index + 1) + " "
      const failures = outcomes
        .filter(([, observed, limit]) => observed === null || observed > limit)
        .map(([label, observed, limit]) => prefix + label + ": " + observed + " ms (target ≤" + limit + " ms)")
      if (sample.framesWithin33MsPercent < 95) failures.push(prefix + "frames within 33.4 ms: " + sample.framesWithin33MsPercent + "% (target ≥95%)")
      if (sample.longTasksMs.some((duration) => duration >= 50)) failures.push(prefix + "contained a long task")
      return failures
    }))
    assert.deepEqual(missed, [], "Timed move and resize committed, but the frame targets were missed")
  }],
  ["M13", "Agent discovery, move, create and confirmed removal", examples.agent, async ({ page, framework }) => {
    const proof = await page.evaluate(async () => {
      const fixture = window.__kfCalendarProof
      if (!fixture) throw new Error("The proof fixture must expose the framework's createAgent under ?proof=1.")
      const agent = fixture.createAgent()
      const entry = agent.snapshot().find(({ component }) => component === "event-calendar")
      if (!entry) throw new Error("Calendar missing from snapshot")
      const matches = await agent.query({ within: entry.ref, text: "Dr. Rao" })
      return { entry: { actions: entry.actions, view: entry.view, date: entry.date, timeZone: entry.timeZone, visibleRange: entry.visibleRange }, serialized: JSON.stringify(entry), matches: JSON.stringify(matches) }
    })
    assert.match(proof.matches, /visit-rao-1203/)
    assert.doesNotMatch(proof.serialized, /East wing|Anika Rao|event-calendar-ledger/)
    track(framework, "M13 snapshot", proof.entry)
    const answer = await page.evaluate(async () => {
      const fixture = window.__kfCalendarProof
      const agent = fixture.createAgent()
      const entry = agent.snapshot().find(({ component }) => component === "event-calendar")
      const action = (name, args) => agent.act({ steps: [{ ref: entry.ref, action: name, args }] })
      const id = "visit-rao-1203"
      const select = await action("selectEvent", [id])
      const move = await action("moveEvent", [id, "2026-12-04T15:00:00-05:00"])
      const create = await action("createEvent", [{
        allDay: false, title: "Agent follow-up", start: "2026-12-04T16:00:00-05:00", end: "2026-12-04T16:30:00-05:00",
      }])
      const removal = await action("removeEvent", [id])
      return { select, move, create, removal }
    })
    for (const response of Object.values(answer)) assert.equal(response.ok, true, response.error?.message)
    const request = page.getByRole("alertdialog")
    await request.waitFor({ state: "visible" })
    assert.equal(await event(page, "visit-rao-1203").count(), 1, "Requesting removal must leave the event in place")
    const refused = await confirmWithAgent(page, false)
    assert.equal(refused.ok, false)
    assert.equal(await event(page, "visit-rao-1203").count(), 1)
    if (!await request.isVisible()) {
      await page.evaluate(async () => {
        const agent = window.__kfCalendarProof.createAgent()
        const entry = agent.snapshot().find(({ component }) => component === "event-calendar")
        await agent.act({ steps: [{ ref: entry.ref, action: "removeEvent", args: ["visit-rao-1203"] }] })
      })
      await request.waitFor({ state: "visible" })
    }
    const approved = await confirmWithAgent(page, true)
    assert.equal(approved.ok, true, approved.error?.message)
    await event(page, "visit-rao-1203").waitFor({ state: "detached" })
    const history = (await changes(page)).map(({ reason, source, mutation }) => ({
      reason, source, kind: mutation.kind,
      start: mutation.after?.start, end: mutation.after?.end,
      id: mutation.kind === "create" ? "<generated>" : mutation.id,
    }))
    assert.deepEqual(history.map(({ kind }) => kind), ["move", "create", "remove"])
    assert.ok(history.every((entry) => entry.source === "agent"), "All three commits need to identify the agent source")
    track(framework, "M13 transaction details", history)
  }],
  ["M14", "Compact touch, RTL and reduced motion", examples.week, async ({ page, prefix }) => {
    const root = calendar(page)
    assert.equal(await root.getAttribute("data-compact"), "")
    assert.equal(await part(page, "column-header").count(), 1)
    assert.equal(await part(page, "day-strip").locator("button").count(), 7)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
    assert.equal(overflow, false)
    await event(page, "visit-rao-1203").tap()
    await editButton(page).tap()
    await dialog(page, "Edit event").waitFor({ state: "visible" })
    await picture(page, prefix + "-compact-dark-editor")
    await button(page, "Cancel").tap()
    await dialog(page, "Edit event").waitFor({ state: "hidden" })
    await view(page, "month")
    await attr(root, "data-view", "month")
    assert.equal(await part(page, "agenda-group").count(), 1)
    const cells = await part(page, "cell").evaluateAll((elements) => elements.slice(0, 2).map((el) => el.getBoundingClientRect().x))
    assert.ok(cells[0] > cells[1], "RTL should lay out logical days right to left")
    const motion = await root.locator("[data-period-motion]").first().evaluate((el) => getComputedStyle(el).animationName)
    assert.equal(motion, "none")
    await picture(page, prefix + "-compact-dark-month")
  }],
  ["M15", "Year overview and calendar entry", examples.month, async ({ page }) => {
    await view(page, "year")
    await attr(calendar(page), "data-view", "year")
    const months = calendar(page).locator('section[aria-label]')
    assert.equal(await months.count(), 12)
    const tabbableDates = months.locator(slot("day-button") + ':not([tabindex="-1"]):not(:disabled)')
    const december = months.filter({ has: page.getByRole("heading", { name: "December", exact: true }) })
    const date = december.getByRole("button", { name: /10 December 2026, 5 events/ })
    const tabbableDatesBeforeEntry = await tabbableDates.count()
    await date.press("Enter")
    await attr(calendar(page), "data-view", "day")
    await attr(calendar(page), "data-date", "2026-12-10")
    assert.equal(tabbableDatesBeforeEntry, 1, "Year should have one active day tab stop")
  }],
  ["M16", "Availability bands and app assignee filters", examples.week, async ({ page, framework }) => {
    const band = part(page, "cell").and(page.locator('[data-background="Room 3 unavailable"]'))
    assert.ok(await band.count() > 0)
    assert.match(await band.first().getAttribute("aria-label") ?? "", /Room 3 unavailable/)
    await loaded(page, framework, examples.recurrence)
    const clinician = page.getByRole("combobox", { name: "Clinician" })
    if (!await clinician.evaluate((el) => el instanceof HTMLSelectElement)) {
      await clinician.click()
      const list = page.getByRole("listbox").last()
      await list.waitFor({ state: "visible" })
      await checkPattern(page, list, "listbox")
      if (await list.isVisible()) await page.keyboard.press("Escape")
      await list.waitFor({ state: "hidden" })
    }
    await choose(page, clinician, "Dr. Anika Rao", "rao")
    await event(page, "service-window").waitFor({ state: "detached" })
    for (const day of ["2026-11-26", "2026-12-03", "2026-12-10"])
      await event(page, "rounds-" + day).waitFor({ state: "visible" })
  }],
]

async function confirmWithAgent(page, approve) {
  return page.evaluate(async (approve) => {
    const agent = window.__kfCalendarProof.createAgent({ allow: (step) => !step.confirm || approve })
    const confirmation = agent.snapshot().find((entry) => /^(Remove Dr\. Rao|Delete “Dr\. Rao)/.test(entry.label ?? ""))
    const key = [...document.querySelectorAll('[role="alertdialog"] button')].find((el) => /^(Delete event|Confirm event removal)$/.test(el.textContent.trim()))
    const name = key?.textContent.trim() ?? "Confirm event removal"
    return agent.act({ steps: [{ ref: confirmation?.ref ?? name, action: "press", args: [name] }] })
  }, approve)
}

async function measureDrag(page, from, to, measured) {
  await from.scrollIntoViewIfNeeded()
  const start = await from.boundingBox()
  const end = await to.boundingBox()
  assert.ok(start && end)
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
  await page.mouse.down()
  try {
    if (measured) await page.evaluate(() => {
      const info = { frame: [], long: [], input: [], frameId: 0, release: null }
      let last = performance.now()
      const next = (now) => {
        info.frame.push(now - last)
        last = now
        info.frameId = requestAnimationFrame(next)
      }
      info.frameId = requestAnimationFrame(next)
      const observer = PerformanceObserver.supportedEntryTypes.includes("longtask")
        ? new PerformanceObserver((entries) => info.long.push(...entries.getEntries().map(({ duration }) => duration)))
        : null
      observer?.observe({ type: "longtask" })
      const input = () => {
        const timestamp = performance.now()
        queueMicrotask(() => info.input.push(performance.now() - timestamp))
      }
      const release = () => {
        const timestamp = performance.now()
        requestAnimationFrame(() => requestAnimationFrame(() => { info.release = performance.now() - timestamp }))
      }
      addEventListener("pointermove", input, true)
      addEventListener("pointerup", release, { once: true, capture: true })
      window.__kfCalendarFrameCapture = () => {
        cancelAnimationFrame(info.frameId)
        observer?.disconnect()
        removeEventListener("pointermove", input, true)
        return info
      }
    })
    const until = Date.now() + (measured ? 3000 : 100)
    while (Date.now() < until) {
      const x = end.x + end.width / 2 + (Date.now() % 4)
      await page.mouse.move(x, end.y + end.height / 2)
      await page.waitForTimeout(16)
    }
  } finally {
    await page.mouse.up()
  }
  if (!measured) return null
  await page.waitForFunction(() => typeof window.__kfCalendarFrameCapture === "function")
  // Two painted frames conservatively bound release through the next presented update.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const metrics = await page.evaluate(() => window.__kfCalendarFrameCapture())
  const percent = (values, fraction) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * fraction) - 1)] ?? null
  return {
    frames: metrics.frame.length,
    medianMs: percent(metrics.frame, 0.5), p95Ms: percent(metrics.frame, 0.95), maxMs: percent(metrics.frame, 1),
    framesWithin33MsPercent: 100 * metrics.frame.filter((ms) => ms <= 33.4).length / metrics.frame.length,
    longTasksMs: metrics.long,
    eventDispatchP95Ms: percent(metrics.input, 0.95), releaseToSecondFrameMs: metrics.release,
  }
}

async function run() {
  mkdirSync(output, { recursive: true })
  const engines = { chromium, firefox, webkit }
  const tasks = cases.filter(([id]) => selected.length ? selected.includes(id) : !smoke || ["M01", "M04", "M05", "M08", "M14"].includes(id))
  for (const name of browsers) {
    const engine = engines[name]
    if (!engine) throw new Error("Unknown browser " + name)
    if (name !== "chromium" && !existsSync(engine.executablePath())) {
      console.log(name + ": browser executable unavailable")
      notes.push({ browser: name, unavailable: engine.executablePath() })
      continue
    }
    let browser
    try {
      browser = await engine.launch({ headless: true, timeout: launchTimeout, ...(name === "chromium" ? { channel: "chrome" } : {}) })
    } catch (error) {
      const message = String(error.message)
      notes.push({ browser: name, launchError: message })
      results.push({ name, status: "fail", message })
      console.log(name + " FAIL " + message.split("\n")[0])
      continue
    }
    try {
      for (const framework of frameworks) {
        if (!roots[framework]) throw new Error("Unknown framework " + framework)
        for (const [id, title, example, verify] of tasks) {
          if (smoke && process.env["KF_CALENDAR_" + framework.toUpperCase() + "_URL"] &&
            !process.env["KF_CALENDAR_" + framework.toUpperCase() + "_URL"].includes("{example}") && example !== examples.week) continue
          const compact = id === "M14"
          const settings = { theme: compact ? "dark" : "light", motion: compact ? "springy" : "subtle", rtl: compact }
          const page = await browser.newPage({
            viewport: compact ? { width: 390, height: 900 } : { width: 1280, height: 900 },
            hasTouch: compact, reducedMotion: compact ? "reduce" : "no-preference",
          })
          page.setDefaultTimeout(timeout)
          page.setDefaultNavigationTimeout(timeout)
          const prefix = name + "-" + framework + "-" + id
          const errors = []
          page.on("pageerror", (error) => errors.push(error.message))
          page.on("console", (message) => {
            if (message.type() === "error" && !/Failed to load resource/.test(message.text()) ||
              message.type() === "warning" && /hydrat/i.test(message.text())) errors.push(message.text())
          })
          try {
            await loaded(page, framework, example, settings)
            if (id === "M01") await picture(page, prefix + "-week", calendar(page))
            await verify({ page, framework, prefix })
            assert.deepEqual([...new Set(errors)], [], "Unexpected browser errors")
            results.push({ name, framework, id, title, status: "pass" })
            console.log(prefix + " PASS " + title)
          } catch (error) {
            const message = String(error.message).replace(/\u001b\[[0-9;]*m/g, "")
            results.push({ name, framework, id, title, status: "fail", message, browserErrors: errors })
            console.log(prefix + " FAIL " + message.split("\n").filter((line) => line.trim()).slice(0, 3).join(" | "))
            if (await calendar(page).count().catch(() => 0)) await picture(page, prefix + "-failure").catch(() => {})
          } finally {
            writeFileSync(join(output, "results.json"), JSON.stringify({ results, notes }, null, 2) + "\n")
            await page.close()
          }
        }
      }
    } finally {
      await browser.close()
    }
  }
  writeFileSync(join(output, "results.json"), JSON.stringify({ results, notes }, null, 2) + "\n")
  const passed = results.filter(({ status }) => status === "pass").length
  console.log(passed + "/" + results.length + " interaction cases passed; " + (results.length - passed) + " failed")
  if (!results.length || passed !== results.length) process.exitCode = 1
}

await run()
