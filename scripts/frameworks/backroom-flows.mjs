/* The same browser interactions and assertions run against each installed Backroom target. */
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import { join } from "node:path"
import { chromium, firefox, webkit } from "playwright-core"

async function signInWithCode(page, base) {
  await page.goto(`${base}/sign-in`, { waitUntil: "commit" })
  await page.getByRole("heading", { name: "Sign in", exact: true }).waitFor()
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  const errors = page.locator('[data-slot="field-error"]')
  await errors.filter({ hasText: "Enter your password." }).waitFor()
  await page.getByRole("button", { name: "Fill in", exact: true }).click()
  assert.equal(await page.locator('input[autocomplete="username"]').inputValue(), "niamh@tidelineprints.com")
  assert.equal(await page.locator('input[autocomplete="current-password"]').inputValue(), "tideline-2026")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await page.getByRole("heading", { name: "Enter your code", exact: true }).waitFor()
  assert.equal(new URL(page.url()).searchParams.get("member"), "m1")
  const code = page.locator('input[aria-label="Six-digit code"]')
  await code.fill("123456")
  await errors.filter({ hasText: "That code isn't right, or it has expired. Codes change every 30 seconds." }).waitFor()
  assert.equal(await code.inputValue(), "")
  await code.fill("246810")
  await page.getByRole("heading", { name: "Dashboard", exact: true }).waitFor()
  assert.equal(new URL(page.url()).pathname.replace(/\/$/, ""), new URL(base).pathname.replace(/\/$/, ""))
}

async function openOrder(page, base, number) {
  await page.goto(`${base}/orders/${number}`, { waitUntil: "domcontentloaded" })
  await page.getByRole("heading", { name: `#${number}`, exact: true }).waitFor()
}

async function openFulfilment(page, number) {
  await page.getByRole("button", { name: "Fulfil order", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: `Fulfil order #${number}` })
  await dialog.waitFor()
  return dialog
}

async function fulfilOrder(page, base) {
  await openOrder(page, base, 1460)
  const dialog = await openFulfilment(page, 1460)
  await dialog.getByLabel("Tracking number").fill("ce987654321ie")
  await dialog.getByRole("button", { name: "Fulfil order", exact: true }).click()
  await dialog.waitFor({ state: "hidden" })
  await page.getByText("An Post CE987654321IE", { exact: true }).waitFor()
  await page.getByText("Fulfilled", { exact: true }).waitFor()
}

async function refundOrder(page, base) {
  await openOrder(page, base, 1459)
  await page.getByRole("button", { name: "Refund", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Refund order #1459" })
  const amount = dialog.locator('[data-slot="number-input-control"]')
  await amount.fill("1")
  await amount.press("Tab")
  const confirm = dialog.getByRole("button", { name: /^Refund €1[.,]00$/ })
  assert.equal(await confirm.getAttribute("data-agent-confirm"), "Refunds money on order #1459")
  await confirm.click()
  await dialog.waitFor({ state: "hidden" })
  await page.getByText("Partly refunded", { exact: true }).first().waitFor()
  await page.getByText(/−€1[.,]00/).first().waitFor()
}

async function cancelOrder(page, base) {
  await openOrder(page, base, 1461)
  await page.getByRole("button", { name: "More actions" }).click()
  await page.getByRole("menuitem", { name: "Cancel order", exact: true }).click()
  const dialog = page.getByRole("alertdialog", { name: "Cancel order #1461?" })
  const keep = dialog.getByRole("button", { name: "Keep order" })
  await keep.click()
  await dialog.waitFor({ state: "hidden" })
  assert.equal(await page.getByText("Payment due", { exact: true }).count(), 2)

  await page.getByRole("button", { name: "More actions" }).click()
  await page.getByRole("menuitem", { name: "Cancel order", exact: true }).click()
  const confirm = dialog.getByRole("button", { name: "Cancel order", exact: true })
  assert.equal(await confirm.getAttribute("data-agent-confirm"), "Cancels order #1461")
  await confirm.click()
  await dialog.waitFor({ state: "hidden" })
  await page.getByText("Cancelled", { exact: true }).first().waitFor()
  await page.getByText("Voided", { exact: true }).first().waitFor()
}

async function createOrder(page, base) {
  await page.goto(`${base}/orders/new`, { waitUntil: "domcontentloaded" })
  const next = page.getByRole("button", { name: "Continue", exact: true })
  await page.getByText("Who is it for?", { exact: true }).waitFor()
  await next.click()
  await page.getByRole("group", { name: "Create order" }).getByText("Choose who the order is for.").waitFor()
  await page.getByRole("combobox", { name: "Customer", exact: true }).fill("Clara Moreau")
  await page.getByRole("option", { name: "Clara Moreau", exact: true }).click()
  await next.click()
  await page.getByRole("button", { name: "Add", exact: true }).click()
  await page.getByRole("list", { name: "Prints in this order" }).getByText("The jetty", { exact: true }).waitFor()
  await next.click()
  await page.getByText("The customer's address is filled in; change it for a gift.").waitFor()
  await page.getByText("Collected from the studio", { exact: true }).click()
  assert.equal(await page.getByRole("radio", { name: /^Collected from the studio/ }).getAttribute("aria-checked"), "true")
  await next.click()
  await page.getByText("How is it paid?", { exact: true }).waitFor()
  await page.getByText("Send an invoice", { exact: true }).click()
  assert.equal(await page.getByRole("radio", { name: /^Send an invoice/ }).getAttribute("aria-checked"), "true")
  await page.getByRole("button", { name: /^Create order ·/ }).click()
  await page.getByRole("heading", { name: "#1462", exact: true }).waitFor()
  await page.getByText("Order created by staff.", { exact: true }).waitFor()
  await page.getByText("Clara Moreau", { exact: true }).first().waitFor()
  await page.getByText("Payment due", { exact: true }).first().waitFor()
  assert.equal(new URL(page.url()).pathname, new URL(`${base}/orders/1462`).pathname)
}

async function printAndDownloadInvoice(page, base) {
  await openOrder(page, base, 1458)
  await page.getByRole("button", { name: "More actions" }).click()
  await page.getByRole("menuitem", { name: "Print invoice" }).click()
  await page.getByRole("heading", { name: "Invoice INV-1458" }).waitFor()
  await page.evaluate(() => {
    window.print = () => { document.documentElement.dataset.printInvoked = "true" }
  })
  await page.getByRole("button", { name: "Print", exact: true }).click()
  assert.equal(await page.locator("html").getAttribute("data-print-invoked"), "true")

  await page.emulateMedia({ media: "print" })
  try {
    assert.equal(await page.locator("[data-print-hide]").isVisible(), false)
    assert.equal(await page.getByRole("article", { name: "Invoice INV-1458" }).isVisible(), true)
  } finally {
    await page.emulateMedia({ media: "screen" })
  }

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download as PDF" }).click(),
  ])
  assert.match(download.suggestedFilename(), /-invoice-1458\.pdf$/)
  const stream = await download.createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  const pdf = Buffer.concat(chunks).toString("latin1")
  assert.match(pdf, /^%PDF-1\./)
  assert.match(pdf, /\/Type \/Page\b/)
  assert.match(pdf, /startxref\s+\d+\s+%%EOF\s*$/)
}

async function tabTo(page, target, max = 180) {
  await target.waitFor()
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      assert.equal(await target.evaluate((element) => element.matches(":focus-visible")), true)
      return
    }
    await page.keyboard.press("Tab")
  }
  assert.fail(`Tab did not reach ${target}`)
}

async function fulfilOrderWithKeyboard(page, base) {
  await page.goto(`${base}/orders`, { waitUntil: "domcontentloaded" })
  const order = page.locator('[aria-label="Order 1460"]')
  await tabTo(page, order)
  await page.keyboard.press("Enter")
  await page.getByRole("heading", { name: "#1460", exact: true }).waitFor()
  const open = page.getByRole("button", { name: "Fulfil order", exact: true })
  await tabTo(page, open)
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Fulfil order #1460" })
  await dialog.waitFor()
  await tabTo(page, dialog.getByLabel("Tracking number"), 12)
  await page.keyboard.type("CE123456789IE")
  await tabTo(page, dialog.getByRole("button", { name: "Fulfil order", exact: true }), 12)
  await page.keyboard.press("Enter")
  await dialog.waitFor({ state: "hidden" })
  await page.getByText("An Post CE123456789IE", { exact: true }).waitFor()
}

async function markOrderPaid(page, base) {
  await openOrder(page, base, 1461)
  await page.getByRole("button", { name: "More actions" }).click()
  await page.getByRole("menuitem", { name: "Mark as paid" }).click()
  await page.getByText("Paid", { exact: true }).first().waitFor()
  assert.equal(await page.getByText("Payment due", { exact: true }).count(), 0)
}

async function editVariantPrice(page, base) {
  await page.goto(`${base}/products/p01`, { waitUntil: "commit" })
  const price = page.locator('[data-slot="number-input-control"][aria-label^="Price,"]').first()
  await price.waitFor()
  const title = await page.locator("[data-page-heading]").innerText()
  const before = Number((await price.inputValue()).replace(/[^\d.-]/g, ""))
  const next = before + 20
  await price.fill(String(next))
  await price.press("Tab")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await page.getByText("Product saved", { exact: true }).waitFor()

  await page.getByLabel("Back to products", { exact: true }).click()
  await page.getByRole("heading", { name: "Products", exact: true }).waitFor()
  await page.getByRole("link", { name: title, exact: true }).click()
  await price.waitFor()
  assert.equal(Number((await price.inputValue()).replace(/[^\d.-]/g, "")), next)
  assert.equal(await page.getByRole("button", { name: "Save", exact: true }).isDisabled(), true)
}

async function adjustVariantStock(page, base) {
  await page.goto(`${base}/inventory?product=p01`, { waitUntil: "commit" })
  await page.getByRole("heading", { name: "Inventory", exact: true }).waitFor()
  // The server's HTML has the button before the page can open it: wait until the page is live.
  await page.waitForFunction(() => window.__kfAgent?.snapshot().length)
  const trigger = page.getByRole("button", { name: /^Adjust stock,/ }).first()
  const label = await trigger.getAttribute("aria-label")
  const match = label?.match(/, (\d+) available$/)
  assert.ok(match, `Expected available quantity in ${label}`)
  const [, quantity] = match
  await trigger.click()
  const dialog = page.getByRole("dialog", { name: "Adjust stock" })
  await dialog.waitFor()
  await dialog.getByLabel("Reason", { exact: true }).click()
  await page.getByRole("option", { name: "Correction", exact: true }).click()
  await dialog.getByText("Change by", { exact: true }).waitFor()
  const input = dialog.locator('[data-slot="number-input-control"]')
  await input.fill("7")
  await dialog.getByRole("button", { name: "Save", exact: true }).click()
  await dialog.waitFor({ state: "hidden" })
  await page.getByRole("button", { name: label.replace(/\d+ available$/, `${Number(quantity) + 7} available`), exact: true }).waitFor()
}

async function addAndExportCustomer(page, base) {
  await page.goto(`${base}/customers`, { waitUntil: "commit" })
  await page.getByRole("button", { name: "Add customer", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Add customer" })
  await dialog.getByRole("textbox", { name: "Name", exact: true }).fill("Avery Morgan")
  await dialog.getByRole("textbox", { name: "Email", exact: true }).fill("avery.morgan@example.com")
  await dialog.getByRole("textbox", { name: "Town or city", exact: true }).fill("Galway")
  await dialog.getByRole("button", { name: "Add customer", exact: true }).click()
  await page.getByRole("heading", { name: "Avery Morgan", exact: true }).waitFor()
  await page.getByLabel("Back to customers", { exact: true }).click()

  const downloadEvent = page.waitForEvent("download")
  await page.getByRole("button", { name: "Export", exact: true }).click()
  const download = await downloadEvent
  assert.match(download.suggestedFilename(), /^customers-\d+\.csv$/)
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const csv = Buffer.concat(chunks).toString("utf8")
  assert.match(csv, /^\uFEFFName,Email,Phone,Company,City,Country,/)
  assert.match(csv, /Avery Morgan,avery\.morgan@example\.com,,,Galway,Ireland,/)
}

const route = (base, path) => base.replace(/\/$/, "") + path

async function reviewFlow(page, base) {
  await page.goto(route(base, "/reviews"), { waitUntil: "domcontentloaded" })
  await page.getByRole("link", { name: "Review: Even better on the wall", exact: true }).click()
  await page.getByRole("heading", { name: "Even better on the wall", exact: true }).waitFor()
  const reply = "Thank you for hanging one of our prints."
  await page.getByRole("textbox", { name: "Reply to the review" }).fill(reply)
  await page.getByRole("button", { name: "Post reply", exact: true }).click()
  await page.getByText(reply, { exact: true }).waitFor()
  await page.getByRole("link", { name: "Back to reviews", exact: true }).click()
  await page.getByPlaceholder("Search reviews", { exact: true }).fill("Lovely, a little slow")
  await page.getByRole("link", { name: "Review: Lovely, a little slow", exact: true }).click()
  await page.getByRole("heading", { name: "Lovely, a little slow", exact: true }).waitFor()
  await page.getByRole("button", { name: "Hide from the shop", exact: true }).click()
  await page.getByRole("button", { name: "Publish review", exact: true }).waitFor()
  await page.getByText("Hidden: only the team sees this review.", { exact: true }).waitFor()
}

async function discountFlow(page, base) {
  await page.goto(route(base, "/discounts"), { waitUntil: "domcontentloaded" })
  await page.getByRole("button", { name: "Create discount", exact: true }).click()
  const sheet = page.getByRole("dialog", { name: "Create discount", exact: true })
  await sheet.getByRole("textbox", { name: "Code", exact: true }).fill("HARBOUR15")
  await sheet.getByRole("button", { name: "Create discount", exact: true }).click()
  await sheet.waitFor({ state: "hidden" })
  await page.getByRole("button", { name: "Edit HARBOUR15", exact: true }).waitFor()

  await page.getByRole("button", { name: "Import", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Import discounts", exact: true })
  const csv = "code,kind,value,minimum,applies_to,starts,ends,limit\r\nPARITY12,percent,12,0,all,2026-11-01,,\r\n"
  await dialog.locator('input[type="file"]').setInputFiles({ name: "parity-discounts.csv", mimeType: "text/csv", buffer: Buffer.from(csv) })
  await dialog.getByText("parity-discounts.csv: 1 discount ready", { exact: true }).waitFor()
  await dialog.getByRole("button", { name: "Import 1", exact: true }).click()
  await dialog.waitFor({ state: "hidden" })
  await page.getByRole("button", { name: "Edit PARITY12", exact: true }).waitFor()
}

async function payoutFlow(page, base) {
  await page.goto(route(base, "/payouts"), { waitUntil: "domcontentloaded" })
  await page.getByRole("link", { name: /^Next payout, / }).click()
  await page.getByText("Payments and refunds", { exact: true }).waitFor()
  assert.equal(await page.locator("tfoot td").first().getAttribute("colspan"), "3")
  const exporting = page.waitForEvent("download")
  await page.getByRole("button", { name: "Export", exact: true }).click()
  const download = await exporting
  assert.match(download.suggestedFilename(), /^tideline-prints-payouts-\d{4}-\d{2}-\d{2}\.csv$/)
  const stream = await download.createReadStream()
  assert.ok(stream)
  const parts = []
  for await (const part of stream) parts.push(part)
  const text = Buffer.concat(parts).toString("utf8")
  assert.match(text, /Payout,Status,Sent \(UTC\),Arrives \(UTC\),Bank,Type,Order,Customer,Taken \(UTC\),Gross,Fee,Net,Currency/)
  assert.match(text, /po-\d{4}-\d{2}-\d{2},Scheduled,.*,(Payment|Refund),#\d+,.*EUR/)
}

async function inboxFlow(page, base) {
  await page.goto(route(base, "/inbox"), { waitUntil: "domcontentloaded" })
  await page.getByRole("link", { name: /Oak frame for the gift order/ }).click()
  const thread = page.getByRole("region", { name: /Conversation with Clara/ })
  const editor = thread.getByRole("textbox", { name: /Reply to Clara/ })
  await thread.getByRole("button", { name: "Saved replies", exact: true }).click()
  await page.getByRole("menuitem", { name: "Frames", exact: true }).click()
  const text = "Every size comes unframed, in natural oak or in black ash. Frames add €55 to €125 depending on the size."
  assert.equal(await editor.inputValue(), text)
  await thread.getByRole("button", { name: "Send", exact: true }).click()
  await thread.getByText(text, { exact: true }).waitFor()
  assert.equal(await editor.inputValue(), "")
}

async function changeTeamRole(page, base) {
  const settings = `${base.replace(/\/$/, "")}/settings/team`
  await page.goto(settings, { waitUntil: "domcontentloaded" })
  await page.getByRole("heading", { name: "Settings", exact: true }).waitFor()

  const trigger = page.getByLabel("Role for Tomás Reilly", { exact: true })
  await trigger.getByText("Staff", { exact: true }).waitFor()
  const owner = page.getByLabel("Role for Niamh Brennan", { exact: true })
  assert.equal(await owner.isDisabled(), true, "the owner role is locked")

  await trigger.click()
  await page.getByRole("option", { name: "Viewer", exact: true }).click()
  await trigger.getByText("Viewer", { exact: true }).waitFor()

  // Reopen the picker to prove the change reached its controlled value.
  await trigger.click()
  const selected = page.getByRole("option", { name: "Viewer", exact: true })
  assert.equal(await selected.getAttribute("aria-selected"), "true")
  await page.keyboard.press("Escape")
}

const heading = (page) => page.locator("[data-page-heading]")
const palette = (page) => page.locator('[data-slot="command"]')
const sidebar = (page) => page.locator('[data-slot="sidebar"]')
const shell = (page) => page.locator('[data-slot="sidebar-provider"]')
const drawer = (page) => page.locator('[data-slot="drawer-content"]')

async function pressShortcut(page, key) {
  const platform = await page.evaluate(() => navigator.platform)
  await page.keyboard.press(`${/Mac|iPhone|iPad/.test(platform) ? "Meta" : "Control"}+${key}`)
}

async function commandSearchOrder(page, base) {
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60_000 })
  await page.getByRole("heading", { name: "Dashboard", exact: true }).waitFor()
  await pressShortcut(page, "k")
  const field = palette(page).getByRole("combobox", { name: "Search pages, orders and commands" })
  await field.waitFor()
  const recent = palette(page).getByRole("group", { name: "Recent orders" })
  const firstOrder = recent.getByRole("option").first()
  await firstOrder.waitFor()
  const number = (await firstOrder.innerText()).match(/#(\d+)/)?.[1]
  assert.ok(number, "The command menu shows an order number")
  await field.fill(number)
  const matching = palette(page).getByRole("option", { name: new RegExp(`#${number}\\b`) })
  await matching.waitFor()
  await field.press("Enter")
  await page.waitForURL((url) => url.pathname === `${new URL(base).pathname.replace(/\/$/, "")}/orders/${number}`)
  await page.getByRole("heading", { name: `#${number}`, exact: true }).waitFor()
  await palette(page).waitFor({ state: "hidden" })
}

async function toggleSidebar(page, base) {
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60_000 })
  await heading(page).waitFor()
  if ((page.viewportSize()?.width ?? 1440) < 768) {
    await page.getByRole("button", { name: "Open sidebar" }).tap()
    await page.getByRole("button", { name: "Close sidebar" }).waitFor()
    await sidebar(page).getByRole("link", { name: /^Orders/ }).tap()
    await page.getByRole("heading", { name: "Orders", exact: true }).waitFor()
    await sidebar(page).getByRole("link", { name: /^Orders/ }).waitFor()
    assert.notEqual(await sidebar(page).getAttribute("data-open"), null)
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Open sidebar" }).waitFor()
    return
  }
  const wasCollapsed = (await sidebar(page).getAttribute("data-collapsed")) !== null
  const changed = wasCollapsed ? "Collapse sidebar" : "Expand sidebar"
  await pressShortcut(page, "b")
  await page.locator(`[data-slot="sidebar-trigger"][aria-label="${changed}"]`).waitFor({ state: "attached" })
  assert.notEqual((await sidebar(page).getAttribute("data-collapsed")) !== null, wasCollapsed)
  await pressShortcut(page, "b")
  await page.locator(`[data-slot="sidebar-trigger"][aria-expanded="${!wasCollapsed}"]`).waitFor({ state: "attached" })
}

async function changeAppearance(page, base) {
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60_000 })
  await heading(page).waitFor()
  const appearanceButton = page.getByRole("button", { name: "Appearance settings", exact: true })
  if ((page.viewportSize()?.width ?? 1440) >= 640) {
    await appearanceButton.click()
  } else {
    await page.locator("header").getByRole("button", { name: /^Account:/ }).click()
    await page.getByRole("menuitem", { name: "Appearance", exact: true }).click()
  }
  const panel = drawer(page)
  await panel.getByRole("heading", { name: "Appearance", exact: true }).waitFor()
  const choose = (group, item) => panel.getByRole("radiogroup", { name: group, exact: true })
    .getByRole("radio", { name: item, exact: true }).click()

  await choose("Theme", "Dark")
  await page.waitForFunction(() => document.documentElement.classList.contains("dark"))
  await choose("Sidebar style", "Floating")
  assert.equal(await shell(page).getAttribute("data-sidebar-style"), "floating")
  await choose("Density", "Compact")
  assert.equal(await shell(page).getAttribute("data-density"), "compact")
  await choose("Reading direction", "Right to left")
  await page.waitForFunction(() => document.documentElement.dir === "rtl")
  await choose("Motion style", "Springy")
  await page.waitForFunction(() => document.documentElement.dataset.motion === "springy")
  const speed = panel.getByRole("slider", { name: "Motion speed", exact: true })
  await speed.press("ArrowUp")
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue("--kf-speed") === "1.25")
  await panel.getByRole("button", { name: "Play again", exact: true }).click()

  await panel.getByRole("button", { name: "Reset all", exact: true }).click()
  await page.waitForFunction(() => {
    const html = document.documentElement
    return html.dir === "ltr" && html.dataset.motion === "subtle" && html.style.getPropertyValue("--kf-speed") === "0.7"
  })
  assert.equal(await shell(page).getAttribute("data-density"), "comfortable")
  assert.equal(await shell(page).getAttribute("data-sidebar-style"), "inset")
  await page.keyboard.press("Escape")
  await panel.waitFor({ state: "hidden" })
}

async function agentChangeTheme(page, base) {
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60_000 })
  await heading(page).waitFor()
  await page.waitForFunction(() => Boolean(window.__kfAgent?.snapshot().length))
  const opened = await page.evaluate(() => window.__kfAgent.act({
    steps: [{ ref: "Appearance settings", action: "press" }],
  }))
  assert.equal(opened.ok, true, JSON.stringify(opened))
  await drawer(page).getByRole("heading", { name: "Appearance", exact: true }).waitFor()
  const changed = await page.evaluate(() => {
    const theme = window.__kfAgent.snapshot().find((component) => component.label === "Theme" && component.actions.includes("setValue"))
    return theme
      ? window.__kfAgent.act({ steps: [{ ref: theme.ref, action: "setValue", args: ["Dark"] }] })
      : { ok: false, error: "Theme segmented control is missing from agent snapshot" }
  })
  assert.equal(changed.ok, true, JSON.stringify(changed))
  await page.waitForFunction(() => document.documentElement.classList.contains("dark"))
}

async function agentSignOutConfirmation(page, base) {
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60_000 })
  await heading(page).waitFor()
  await page.waitForFunction(() => Boolean(window.__kfAgent?.snapshot().length))
  const opened = await page.evaluate(() => {
    const account = window.__kfAgent.snapshot().find((component) => component.component === "menu" && component.label?.startsWith("Account:"))
    return account
      ? window.__kfAgent.act({ steps: [{ ref: account.ref, action: "press", args: ["Sign out"] }] })
      : { ok: false, error: "Account menu is missing from agent snapshot" }
  })
  assert.equal(opened.ok, true, JSON.stringify(opened))
  const signOut = page.getByRole("alertdialog", { name: /^Sign out of / })
  await signOut.waitFor()

  const requestSignOut = () => page.evaluate(() => {
    const dialog = window.__kfAgent.snapshot().find((component) => component.component === "alert-dialog" && component.open && component.buttons?.includes("Sign out"))
    return dialog
      ? window.__kfAgent.act({ steps: [{ ref: dialog.ref, action: "press", args: ["Sign out"] }] })
      : { ok: false, error: "Sign-out dialog is missing from agent snapshot" }
  })
  const confirmation = page.getByRole("alertdialog", { name: "Allow the assistant to do this?" })
  const refused = requestSignOut()
  await confirmation.getByRole("button", { name: "Don't allow", exact: true }).click()
  const refusal = await refused
  assert.equal(refusal.ok, false, JSON.stringify(refusal))
  await signOut.waitFor()
  assert.equal(new URL(page.url()).pathname, new URL(base).pathname)
  const allowed = requestSignOut()
  await confirmation.getByRole("button", { name: "Allow", exact: true }).click()
  const approval = await allowed
  assert.equal(approval.ok, true, JSON.stringify(approval))
  await page.getByRole("heading", { name: "Sign in", exact: true }).waitFor()
}

async function ordersHistory(page, base) {
  await page.goto(base + "/orders?q=1460", { waitUntil: "domcontentloaded" })
  const link = page.getByRole("link", { name: "Order 1460", exact: true })
  await link.click()
  await page.getByRole("heading", { name: "#1460", exact: true }).waitFor()
  await page.goBack()
  assert.equal(new URL(page.url()).searchParams.get("q"), "1460")
  await link.waitFor()
  await page.goForward()
  await page.getByRole("heading", { name: "#1460", exact: true }).waitFor()
  await page.goto(base + "/missing-address", { waitUntil: "domcontentloaded" })
  await page.getByText("Error 404", { exact: false }).last().waitFor()
}

async function agentAct(page, steps) {
  await page.waitForFunction(() => window.__kfAgent?.snapshot().length)
  return page.evaluate((steps) => window.__kfAgent.act({ steps }), steps)
}

async function agentFulfil(page, base) {
  await openOrder(page, base, 1460)
  const result = await agentAct(page, [
    { ref: "Fulfil order", action: "press" },
    { ref: "Tracking number", action: "setValue", args: ["CE123456789IE"] },
    { ref: "Fulfil order #1460", action: "press", args: ["Fulfil order"] },
  ])
  assert.ok(result.ok, JSON.stringify(result))
  await page.getByText("An Post CE123456789IE", { exact: true }).waitFor()
}

async function agentRefund(page, base) {
  await openOrder(page, base, 1460)
  const dialog = page.getByRole("dialog", { name: "Refund order #1460" })
  const confirm = page.getByRole("alertdialog", { name: "Allow the assistant to do this?" })

  async function request() {
    if (!await dialog.isVisible()) {
      const opened = await agentAct(page, [{ ref: "Refund", action: "press" }])
      assert.ok(opened.ok, JSON.stringify(opened))
    }
    await dialog.waitFor()
    const entries = await page.evaluate(() => window.__kfAgent.snapshot())
    const amount = entries.find((entry) => entry.component === "number-input")
    assert.ok(amount, "The agent can read the refund amount field")
    const changed = await agentAct(page, [{ ref: amount.ref, action: "setValue", args: [12] }])
    assert.ok(changed.ok, JSON.stringify(changed))
    const submit = await page.evaluate(() => window.__kfAgent.snapshot().find((entry) => entry.confirm === "Refunds money on order #1460"))
    assert.equal(submit?.label, "Refund €12.00")
    return { ref: submit.ref, action: "press" }
  }

  const [denied] = await Promise.all([
    agentAct(page, [await request()]),
    confirm.getByRole("button", { name: "Don't allow", exact: true }).click(),
  ])
  assert.equal(denied.ok, false)
  assert.equal(await page.getByText("Partly refunded", { exact: true }).count(), 0)

  await openOrder(page, base, 1460)
  const [result] = await Promise.all([
    agentAct(page, [await request()]),
    confirm.getByRole("button", { name: "Allow", exact: true }).click(),
  ])
  assert.ok(result.ok, JSON.stringify(result))
  await page.getByText("Partly refunded", { exact: true }).first().waitFor()
}

/* An agent lowers stock by one with a Correction. Lowering stock asks the person first: refusing keeps the
   number, allowing saves it. */
async function agentAdjustStock(page, base) {
  const confirm = page.getByRole("alertdialog", { name: "Allow the assistant to do this?" })
  const available = async () => {
    /* While the popover plays its exit, its trigger is still named by the open popover's title. */
    await page.waitForFunction(() => window.__kfAgent.snapshot().some((entry) => entry.component === "popover" && /^Adjust stock, The jetty, 30×40 cm · Unframed, \d+ available$/.test(entry.label ?? ""))).catch(() => {})
    const entries = await page.evaluate(() => window.__kfAgent.snapshot())
    const trigger = entries.find((entry) => entry.component === "popover" && /^Adjust stock, The jetty, 30×40 cm · Unframed, \d+ available$/.test(entry.label ?? ""))
    assert.ok(trigger, "The agent can find the stock popover")
    return { ref: trigger.ref, count: Number(trigger.label.match(/(\d+) available$/)[1]) }
  }
  async function request() {
    await page.goto(`${base}/inventory?product=p01`, { waitUntil: "commit" })
    await page.getByRole("heading", { name: "Inventory", exact: true }).waitFor()
    await page.waitForFunction(() => window.__kfAgent?.snapshot().length)
    const before = await available()
    const opened = await agentAct(page, [{ ref: before.ref, action: "press" }])
    assert.ok(opened.ok, JSON.stringify(opened))
    let entries = await page.evaluate(() => window.__kfAgent.snapshot())
    const reason = entries.find((entry) => entry.component === "select" && entry.label === "Reason")
    assert.ok(reason, "The agent can read the Reason select")
    const changed = await agentAct(page, [{ ref: reason.ref, action: "setValue", args: ["correction"] }])
    assert.ok(changed.ok, JSON.stringify(changed))
    await page.waitForFunction(() => window.__kfAgent.snapshot().some((entry) => entry.component === "number-input" && entry.label === "Change by"))
    entries = await page.evaluate(() => window.__kfAgent.snapshot())
    const amount = entries.find((entry) => entry.component === "number-input" && entry.label === "Change by")
    const set = await agentAct(page, [{ ref: amount.ref, action: "setValue", args: [-1] }])
    assert.ok(set.ok, JSON.stringify(set))
    entries = await page.evaluate(() => window.__kfAgent.snapshot())
    const save = entries.find((entry) => entry.component === "button" && entry.label === "Save")
    assert.ok(save, "The agent can find Save")
    return { before: before.count, step: { ref: save.ref, action: "press" } }
  }

  const first = await request()
  const [denied] = await Promise.all([
    agentAct(page, [first.step]),
    confirm.getByRole("button", { name: "Don't allow", exact: true }).click(),
  ])
  assert.equal(denied.ok, false)
  /* Refusing keeps the form open with the draft, as the person left it; they close it themselves. */
  await page.locator('[data-slot="popover-content"]').getByRole("button", { name: "Cancel", exact: true }).click()
  await page.waitForFunction(() => !window.__kfAgent.snapshot().some((entry) => entry.component === "popover" && entry.open))
  assert.equal((await available()).count, first.before)

  const second = await request()
  const [result] = await Promise.all([
    agentAct(page, [second.step]),
    confirm.getByRole("button", { name: "Allow", exact: true }).click(),
  ])
  assert.ok(result.ok, JSON.stringify(result))
  await page.waitForFunction((count) => window.__kfAgent.snapshot().some((entry) => entry.component === "popover" && entry.label === `Adjust stock, The jetty, 30×40 cm · Unframed, ${count} available`), second.before - 1)
}

const flows = [
  signInWithCode, fulfilOrder, refundOrder, cancelOrder, createOrder,
  editVariantPrice, adjustVariantStock, addAndExportCustomer, reviewFlow, discountFlow,
  payoutFlow, printAndDownloadInvoice, inboxFlow, changeTeamRole,
  changeAppearance, commandSearchOrder, toggleSidebar, ordersHistory, fulfilOrderWithKeyboard, markOrderPaid,
  agentChangeTheme, agentFulfil, agentRefund, agentAdjustStock, agentSignOutConfirmation,
]

const bases = process.argv.slice(2).map((url) => url.replace(/\/$/, ""))
assert.ok(bases.length, "Usage: node scripts/frameworks/backroom-flows.mjs <base-url> [base-url ...]")
const types = { chrome: chromium, firefox, webkit }
const engine = process.env.KF_BACKROOM_BROWSER ?? "chrome"
assert.ok(types[engine], "Unknown browser " + engine)
const browser = await types[engine].launch(engine === "chrome" ? { channel: "chrome", headless: true } : { headless: true })
const selected = new RegExp(process.env.KF_BACKROOM_FLOWS ?? ".")
const width = Number(process.env.KF_BACKROOM_WIDTH ?? 1440)
const stepTimeout = Number(process.env.KF_BACKROOM_STEP_TIMEOUT ?? 15000)
const shots = process.env.KF_BACKROOM_SHOTS
if (shots) await mkdir(shots, { recursive: true })

let failed = 0
let checked = 0
try {
  for (const base of bases) {
    for (const flow of flows.filter((flow) => selected.test(flow.name))) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 780 : 900 },
        hasTouch: width === 390,
        colorScheme: process.env.KF_BACKROOM_THEME === "dark" ? "dark" : "light",
        reducedMotion: process.env.KF_BACKROOM_REDUCED_MOTION ? "reduce" : "no-preference",
        acceptDownloads: true,
      })
      const errors = []
      page.setDefaultNavigationTimeout(120000)
      page.setDefaultTimeout(stepTimeout)
      page.on("pageerror", (error) => errors.push(error.message))
      page.on("console", (message) => { if (message.type() === "error" || (message.type() === "warning" && /derived_inert|hydrat/i.test(message.text()))) errors.push(message.text()) })
      checked++
      const name = new URL(base).port + "-" + flow.name
      try {
        await flow(page, base)
        if (shots) await page.screenshot({ path: join(shots, name + ".png"), animations: "disabled" })
        assert.deepEqual(errors, [], "runtime errors")
        console.log(name + " passed")
      } catch (error) {
        failed++
        console.error(name + " failed: " + error.message)
        if (shots) await page.screenshot({ path: join(shots, name + "-failed.png"), timeout: 10000 }).catch(() => {})
      } finally {
        await page.close()
      }
    }
  }
} finally {
  await browser.close()
}
console.log(checked - failed + "/" + checked + " Backroom flows passed")
if (!checked || failed) process.exitCode = 1
