// Run from the worktree with KF_SWEEP_OUTPUT set to the job's scratch folder.
import assert from "node:assert/strict"
import fs from "node:fs/promises"
import path from "node:path"
import { chromium } from "playwright-core"
import { createServer } from "vite"

const output = process.env.KF_SWEEP_OUTPUT
assert.ok(output, "Set KF_SWEEP_OUTPUT to the directory for sweep evidence")
const phase = process.argv[2] ?? "after"
const port = Number(process.env.KF_LAB_PORT ?? 4761)
const origin = `http://127.0.0.1:${port}`
const base = "/templates/frontdesk"
const snapshot = process.env.KF_SWEEP_BASELINE
const connect = process.env.KF_SWEEP_CONNECT === "1"
const mount = "/frontdesk-sweep-entry.jsx"
const html = '<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="' + mount + '"></script></body></html>'
const entry = `
import React from "react"
import { createRoot } from "react-dom/client"
import "/app/globals.css"
import { Frontdesk } from "/src/templates/frontdesk/frontdesk"
import { routes } from "/src/templates/frontdesk/routes"
import { frontdeskSeoEntries } from "/src/templates/frontdesk/seo"
import * as data from "/src/templates/frontdesk/data"

const dynamic = {
  "/mail/:id": data.mailThreads[0].id,
  "/chat/channels/:id": data.channels[0].id,
  "/chat/dm/:id": data.directMessages[0].id,
  "/calendar/:id": data.events[0].id,
  "/calendar/calendars/:id": data.calendars[0].id,
  "/tasks/:id": data.tasks[0].id,
  "/tasks/boards/:id": data.boards[0].id,
  "/projects/:id": data.projects[0].id,
  "/files/:id": data.files[0].id,
  "/files/folders/:id": data.folders[0].id,
  "/notes/:id": data.notes[0].id,
  "/crm/contacts/:id": data.contacts[0].id,
  "/crm/companies/:id": data.companies[0].id,
  "/crm/deals/:id": data.deals[0].id,
  "/crm/leads/:id": data.leads[0].id,
  "/crm/activities/:id": data.activities[0].id,
  "/billing/invoices/:id": data.invoices[0].id,
  "/billing/invoices/:id/edit": data.invoices.find(({ status }) => status === "draft").id,
  "/billing/invoices/:id/preview": data.invoices[0].id,
  "/billing/subscriptions/:id": data.subscriptions[0].id,
  "/support/tickets/:id": data.tickets[0].id,
  "/team/users/:id": data.team[1].id,
  "/team/users/:id/edit": data.team[1].id,
  "/team/roles/:id": data.roles[1].id,
  "/team/hiring/:id": data.jobs[0].id,
  "/team/hiring/:id/edit": data.jobs[0].id,
  "/team/hiring/candidates/:id": data.candidates[0].id,
  "/team/blog/:id": data.posts[0].slug,
  "/team/blog/:id/edit": data.posts[0].id,
  "/team/feed/:id": data.feed[0].id,
  "/profiles/user/:id": data.team[1].id,
  "/profiles/company/:id": data.companies[0].id,
  "/help-center/:id": data.articles.find(({ published }) => published).slug,
  "/front/help-center/:id": data.articles.find(({ published }) => published).slug,
}
const router = routes.map(({ pattern }) => pattern)
const seo = Object.keys(frontdeskSeoEntries)
window.sweepRoutes = { router, seo, routes: [...new Set([...router, ...seo])].map(pattern => ({
  pattern, route: pattern.includes(":id") ? pattern.replace(":id", dynamic[pattern] ?? ":id") : pattern,
})) }
const root = createRoot(document.querySelector("#root"))
if (location.pathname.startsWith("/templates/backroom")) {
  import("/src/templates/backroom/backroom").then(({ Backroom }) => root.render(<Backroom basePath="/templates/backroom" />))
} else {
  root.render(<Frontdesk basePath="/templates/frontdesk" siteUrl={location.origin} />)
}
`

const extra = {
  "/calendar": ["?view=week", "?view=day", "?view=agenda"],
  "/crm/deals": ["?view=table"],
  "/crm/activities": ["?log=1"],
  "/team/users": ["?view=cards", "?view=cards&q=zzzzzz"],
  "/team/hiring": ["?view=pipeline"],
  "/pricing": ["?interval=yearly"],
  "/checkout": ["?plan=growth&interval=monthly", "?plan=missing"],
  "/front/checkout": ["?plan=growth&interval=monthly", "?plan=missing"],
  "/sign-in": ["?variant=centered"],
  "/tasks/todo": ["?q=zzzzzz"],
  "/crm/contacts": ["?q=zzzzzz"],
  "/help-center": ["?q=zzzzzz"],
  "/mail": ["?folder=trash"],
  "/files": ["?q=zzzzzz"],
}
const shots = new Set(["ar/1440//calendar", "ar/390//calendar", "ar/1440//wizards/onboarding", "es/390//front"])
const interactive = process.env.KF_SWEEP_INTERACTIONS !== "0"
const actionNames = /^(?:add (?:candidate|contact|company|lead|line item|member|payment method|reaction)|all notifications|appearance|assign member|block type|calendars|change (?:plan|status|start|end|password)|columns|compose|contact support|create (?:key|role)|delete(?: (?:event|note|file|post|task|job))?|duplicate role|edit(?: (?:event|contact|company|lead))?|event actions|expand|file actions|filters?|invite (?:member|teammate)|log activity|macros|manage subscription|merge ticket|more(?: .+)? actions|new (?:direct message|event|folder|note|project|task)|notifications|open (?:thread|menu)|payment methods|reply|forward|schedule(?:…| post)?|select date|share|stage actions.*|upload files|view(?: members)?|workspaces|workspace menu|account menu|toggle sidebar|user menu|bold|insert link|choose date|report a problem)$/i
const secondaryNames = /^(?:delete|rename|edit|change (?:start|end)|move|share|revoke|cancel subscription|pause|unpublish|reset|disable|close ticket|close job|table|headings)/i
const extraActions = /^(?:actions for |ask larkspur|ask settings|api keys|account ·|notifications ·|toggle sidebar|search and commands|choose date,|create api key|add payment method|enable two-step|import members|mark all read|sign in with (?:google|github)|post actions|add a reaction|more (?:options|job actions|post actions)|conversation actions|rows per page|.+, not sorted\.)/i
const shellActions = /^(?:ask larkspur|account ·|notifications|toggle sidebar|search and commands|appearance|workspace)/i
const interactionRoot = /^\/(?:calendar|settings\/(?:security|team|billing|api-keys)|crm|billing|team|support|wizards|files|notes|mail|chat|tasks|projects|sign-in|front|faq|help-center|notifications)/

function collect(page, census = false) {
  return page.evaluate((census) => {
    const visible = (element) => {
      if (!(element instanceof Element) || !element.getClientRects().length) return false
      if (element.closest("[hidden],[data-ending-style],script,style")) return false
      if (element.closest("[inert]") && !element.closest('.select-none[inert][aria-hidden="true"]')) return false
      return element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    }
    const normalize = (value) => (value ?? "").replace(/\s+/g, " ").trim()
    function owner(element) {
      const key = Object.keys(element).find((name) => name.startsWith("__reactFiber$"))
      let fiber = key && element[key]
      for (; fiber; fiber = fiber.return) {
        const match = fiber._debugStack?.stack?.match(/\/(src\/[^\s?:]+\.(?:tsx?|[cm]?jsx?))(?:\?[^\s:]*)?:(\d+):\d+/)
        if (match) return match[1] + ":" + match[2]
      }
      return ""
    }
    function selector(element) {
      const parts = []
      for (let item = element; item && item !== document.body; item = item.parentElement) {
        if (item.hasAttribute("data-frontdesk")) {
          parts.unshift("[data-frontdesk]")
          break
        }
        parts.unshift(`${CSS.escape(item.localName)}:nth-child(${Array.prototype.indexOf.call(item.parentElement.children, item) + 1})`)
      }
      return parts.join(" > ")
    }
    if (census) {
      return [...document.querySelectorAll('button, [role="button"], [role="menuitem"], [role="tab"], [role="combobox"]')].filter((element) =>
        visible(element) && !element.closest("[inert]") && !element.matches(":disabled, [aria-disabled=true]")).map((element) => ({
        name: normalize(element.getAttribute("aria-label") ?? element.getAttribute("title") ?? element.textContent),
        slot: element.getAttribute("data-slot"),
        family: element.hasAttribute("data-data-table-row-menu") ? "row menu" : element.closest("[data-filter]")?.getAttribute("data-filter"),
        selector: selector(element),
      }))
    }
    const items = []
    function add(kind, value, element) {
      const text = normalize(value)
      if (/\b[A-Za-z]{2,}\b/.test(text)) {
        items.push({ kind, text, source: owner(element), tag: element.localName, slot: element.closest("[data-slot]")?.getAttribute("data-slot") })
      }
      if (document.querySelector("[data-frontdesk]")?.getAttribute("lang") === "ar" && !/[A-Za-z]/.test(text) && /[0-9]/.test(text)) {
        items.push({ kind: "ASCII digits", text, source: owner(element), tag: element.localName })
      }
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (visible(node.parentElement) && !node.parentElement.closest("svg title, svg desc")) {
        add(node.parentElement.closest(".sr-only, [role=status], [role=alert] [data-sr-only]") ? "accessible text" : "text", node.data, node.parentElement)
      }
    }
    for (const element of document.querySelectorAll("[aria-label], [placeholder], [title], [data-placeholder], [aria-valuetext], img[alt]")) {
      if (visible(element) && !element.closest("[inert]")) {
        for (const key of ["aria-label", "placeholder", "title", "data-placeholder", "aria-valuetext", "alt"]) add(key, element.getAttribute(key), element)
      }
    }
    for (const input of document.querySelectorAll('input[inputmode="decimal"], input[data-slot="date-picker-input"]')) {
      if (visible(input) && !input.closest("[inert]")) add("input value", input.value, input)
    }
    add("document title", document.title, document.querySelector("[data-frontdesk]"))
    return items
  }, census)
}

await fs.mkdir(output, { recursive: true })
let server
let browser
const rows = new Map()
const coverage = []
const errors = []
function record(items, info) {
  for (const item of items) {
    const key = JSON.stringify([info.pattern, item.text, item.kind, item.source])
    const row = rows.get(key) ?? { pattern: info.pattern, ...item, locales: [], states: [] }
    if (!row.locales.includes(info.locale)) row.locales.push(info.locale)
    if (!row.states.includes(info.state)) row.states.push(info.state)
    rows.set(key, row)
  }
}
try {
  if (!connect) server = await createServer({
    server: { host: "127.0.0.1", port, strictPort: true, watch: null, hmr: false },
    plugins: [{
      name: "frontdesk-sweep",
      resolveId(id) { if (id === mount) return id },
      async load(id) {
        if (id === mount) return entry
        const file = path.relative(process.cwd(), id)
        if (snapshot && file.startsWith("src/templates/frontdesk/") && !file.includes("?")) {
          return fs.readFile(path.join(snapshot, file), "utf8")
        }
      },
      configureServer(vite) {
        vite.middlewares.use(async (req, res, next) => {
          if (req.url === "/api/ask") {
            res.statusCode = 503
            res.end()
            return
          }
          if (!req.url?.startsWith("/templates/")) return next()
          try {
            res.setHeader("Content-Type", "text/html")
            res.end(await vite.transformIndexHtml(req.url, html))
          } catch (error) {
            next(error)
          }
        })
      },
    }],
  })
  await server?.listen()
  browser = await chromium.launch({ channel: "chrome", headless: true })
  const bootstrap = await browser.newPage()
  bootstrap.on("pageerror", (error) => console.error(error))
  await bootstrap.goto(origin + base + "/", { waitUntil: "domcontentloaded", timeout: 90_000 })
  await bootstrap.waitForFunction(() => window.sweepRoutes, undefined, { timeout: 90_000 })
  const catalogue = await bootstrap.evaluate(() => window.sweepRoutes)
  assert.deepEqual([...catalogue.router].sort(), [...catalogue.seo].sort(), "Router and SEO patterns differ")
  assert.ok(catalogue.routes.every(({ route }) => !route.includes(":id")), "Every record route needs a fixture")
  if (phase === "reference") {
    await bootstrap.goto(origin + "/templates/backroom", { waitUntil: "domcontentloaded" })
    await bootstrap.locator("[data-slot=sidebar]").first().waitFor({ timeout: 20_000 }).catch(() => {})
    await bootstrap.screenshot({ path: path.join(output, "reference-backroom.png"), animations: "disabled" })
  }
  await bootstrap.close()

  const match = new RegExp(process.env.KF_SWEEP_MATCH ?? ".")
  const widths = (process.env.KF_SWEEP_WIDTHS ?? "1440,390").split(",").map(Number)
  await Promise.all(widths.map(async (width) => {
    const view = { viewport: { width, height: 900 }, reducedMotion: "reduce" }
    const views = await Promise.all(["en", "ar", "es"].map(async (locale) => {
      const context = await browser.newContext({ ...view, locale })
      await context.addInitScript((locale) => {
        localStorage.setItem("keyframery:frontdesk:appearance", JSON.stringify({ appearance: {
          language: locale, dir: locale === "ar" ? "rtl" : "ltr", theme: "light",
        } }))
      }, locale)
      const page = await context.newPage()
      page.on("pageerror", (error) => errors.push({ locale, route: page.url(), error: error.message }))
      page.on("console", (message) => {
        if (message.type() === "error" && /(?:TypeError|ReferenceError|RangeError):/.test(message.text())) {
          errors.push({ locale, route: page.url(), error: message.text() })
        }
      })
      return [locale, page]
    }))
    const pages = Object.fromEntries(views)
    const transient = '[data-slot="command"]:visible, [data-slot="drawer-content"]:visible, [data-ask-panel]:visible'
    async function closeOverlays(page) {
      for (let attempt = 0; attempt < 3; attempt++) {
        if (!await page.locator(transient).count()) return true
        await page.keyboard.press("Escape")
        await page.waitForTimeout(45)
      }
      return !await page.locator(transient).count()
    }
    async function visit(page, route, locale, reset = false) {
      const href = new URL(origin + base + route)
      href.searchParams.set("lang", locale)
      if (reset || !page.url().startsWith(origin + base) || !await closeOverlays(page)) {
        await page.goto(href.href, { waitUntil: "domcontentloaded" })
      } else {
        await page.evaluate((url) => {
          if (location.href === url) history.replaceState(null, "", url)
          else history.pushState(null, "", url)
          window.dispatchEvent(new PopStateEvent("popstate"))
        }, href.href)
        await page.waitForTimeout(50)
      }
      await page.locator(`[data-frontdesk][lang="${locale}"]`).waitFor()
      if (locale === "ar") assert.equal(await page.locator("[data-frontdesk]").getAttribute("dir"), "rtl")
      return page.url()
    }
    for (const { pattern, route } of catalogue.routes.filter(({ pattern }) => match.test(pattern))) {
      for (const suffix of ["", ...(extra[pattern] ?? [])]) {
        const destination = route + suffix
        try {
          const actions = interactive && !suffix && (pattern === "/" || interactionRoot.test(pattern)) ? await (async () => {
            await visit(pages.en, destination, "en")
            const list = await collect(pages.en, true)
            const hits = list.filter(({ name, slot, family }) =>
              (!shellActions.test(name) || pattern === "/") &&
              (actionNames.test(name) || extraActions.test(name) || family ||
                /event-calendar-(?:event|date-trigger|filters-trigger)|ask-trigger/.test(slot ?? "")))
            const distinct = [...new Map(hits.map((hit) => [
              hit.family ?? (hit.slot === "event-calendar-event" ? hit.slot : hit.name), hit,
            ])).values()]
            return distinct.slice(0, width === 390 ? 10 : 14)
          })() : []
          await Promise.all(views.filter(([locale]) => locale !== "en").map(async ([locale, page]) => {
            const original = await visit(page, destination, locale)
            const info = { pattern, route: destination, locale, width, state: suffix || "page" }
            coverage.push(info)
            record(await collect(page), info)
            if (!suffix && shots.has(`${locale}/${width}/${pattern}`)) {
              const name = pattern.slice(1).replaceAll("/", "-")
              await page.screenshot({ path: path.join(output, `${phase}-${locale}-${width}-${name}.png`), animations: "disabled" })
            }
            for (const action of actions) {
              const target = page.locator(action.selector)
              if (!await target.isVisible()) continue
              // Use a short timeout for controls in a layout that differs by locale.
              if (!await target.click({ timeout: 450 }).then(() => true, () => false)) continue
              const state = "open " + action.name
              coverage.push({ ...info, state })
              record(await collect(page), { ...info, state })
              const menu = page.locator('[role="menu"]:visible').last()
              if (await menu.isVisible()) {
                const menuItem = menu.getByRole("menuitem").first()
                const label = await menuItem.textContent({ timeout: 250 }).catch(() => "")
                if (secondaryNames.test(label?.trim() ?? "") && await menuItem.click({ timeout: 450 }).then(() => true, () => false)) {
                  record(await collect(page), { ...info, state: state + " / " + label.trim() })
                }
              }
              await page.keyboard.press("Escape")
              if (page.url() !== original || !await closeOverlays(page)) {
                await visit(page, destination, locale, true)
              }
            }
            if (interactive && !suffix) {
              const capture = async (state) => {
                coverage.push({ ...info, state })
                record(await collect(page), { ...info, state })
              }
              const search = page.locator('main [data-data-table-search]:visible, main input[type="search"]:visible, main [data-slot=command-input]:visible').first()
              if (await search.isVisible()) {
                await search.fill("zzzzzz")
                await page.waitForTimeout(220)
                await capture("search empty state")
                if (await search.isVisible()) await search.fill("", { timeout: 700 }).catch(() => {})
              }
              if (pattern === "/wizards/onboarding") {
                await visit(page, destination, locale, true)
                const submit = page.locator('main button[type="submit"]:visible').first()
                for (const step of ["invite", "calendar", "contacts", "plan", "finish"]) {
                  if (step === "finish") {
                    await submit.evaluate((button) => button.form.requestSubmit(button))
                    await page.waitForURL((url) => url.pathname === base || url.pathname === base + "/", { timeout: 10000 })
                  } else {
                    await submit.click({ timeout: 10000 })
                  }
                  await capture("onboarding " + step)
                }
              }
              if (pattern === "/wizards/deal") {
                await visit(page, route + "?company=company-001", locale, true)
                await page.locator("[data-slot=stepper-panel]:visible input").first().fill("Sweep sample deal")
                const closeDate = page.locator("[data-close-date] input:visible")
                await closeDate.fill(locale === "ar" ? "٠١/١٢/٢٠٩٩" : "01/12/2099")
                await closeDate.press("Tab")
                const submit = page.locator('main button[type="submit"]:visible').first()
                await submit.click({ timeout: 3500 })
                await capture("deal products")
                const addPlan = page.getByRole("button", { name: /^(?:إضافة خطة|Añadir plan|Agregar plan|Add plan)$/ })
                await addPlan.click({ timeout: 3500 })
                await submit.click({ timeout: 3500 })
                await capture("deal review")
                await submit.click({ timeout: 3500 })
                await page.locator("[data-slot=toast-title]").first().waitFor({ timeout: 3500 })
                await capture("deal created toast")
              }
            }
          }))
        } catch (error) {
          errors.push({ pattern, route: destination, width, error: error.message })
        }
      }
      console.log(width, pattern, rows.size)
      if (coverage.length % 4 === 0) {
        await fs.writeFile(path.join(output, `${phase}-partial-${width}.json`), JSON.stringify({ coverage, errors, rows: [...rows.values()] }))
      }
    }
    await Promise.all(views.map(([, page]) => page.context().close()))
    await fs.writeFile(path.join(output, `${phase}-partial.json`), JSON.stringify({ coverage, errors, rows: [...rows.values()] }))
  }))
} finally {
  await browser?.close()
  await server?.close()
  const sorted = [...rows.values()].sort((a, b) => a.pattern.localeCompare(b.pattern) || a.text.localeCompare(b.text))
  await fs.writeFile(path.join(output, `${phase}-raw.json`), JSON.stringify({ coverage, errors, rows: sorted }, null, 2) + "\n")
  console.log(`${phase}: ${sorted.length} candidates across ${coverage.length} captures, ${errors.length} errors`)
}
assert.equal(errors.length, 0, "See the sweep JSON for browser or coverage failures")
