// Exercise the installed files in an ordinary HTML document without a bundler.
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { chromium } from "playwright-core"
import { installWeb } from "../../packages/labs/bin/web.mjs"
import { templates } from "../../site/lib/templates.ts"
import { webExample } from "./web-examples.mjs"

const root = process.cwd()
const read = file => fs.readFileSync(path.join(root, file), "utf8")
const slugs = JSON.parse(read("site/lib/catalog.generated.json")).entries.map(e => e.slug)
const examples = slugs.flatMap(slug => {
  const dir = [`src/examples/${slug}`, `frameworks/bench/examples/react/${slug}`]
    .find(dir => fs.existsSync(dir + "/usage.tsx"))
  const files = fs.readdirSync(dir).filter(file => file.endsWith(".tsx"))
  return files.map(file => ({ slug, file, ...webExample(slug, file, read(dir + "/" + file)) }))
})
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? "chrome" })
const failures = []
try {
  for (const engine of ["css", "motion"]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keyframery-web-"))
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1360, height: 900 } })
    page.setDefaultTimeout(6000)
    const suffix = engine === "motion" ? "-motion" : ""
    const modules = new Map()
    let current, body, allowed
    function fail(message) {
      failures.push(`${current} (${engine}): ${message}`)
      console.error(failures.at(-1))
    }
    page.on("pageerror", e => fail(e.stack?.slice(0, 360) ?? e.message))
    try {
      process.chdir(dir)
      await installWeb(["--web", "all", ...templates.map(t => t.slug), ...(suffix ? ["--motion"] : [])], key => {
        const item = JSON.parse(read("public/r/" + key + ".json"))
        modules.set(item.name, item.files.map(f => "/" + f.target))
        return item
      })
      process.chdir(root)
      // Keep one physical install, but serve only what each individual command supplies.
      function select(...names) {
        allowed = new Set([...modules.get("styles"), ...modules.get("runtime" + suffix),
          ...names.flatMap(name => modules.get(name + suffix))])
      }
      await page.route("**/*", route => {
        const url = new URL(route.request().url())
        // This example deliberately requests a missing photo to reveal the initials.
        if (current === "avatar/02-fallback.tsx" && url.pathname === "/missing.jpg") {
          return route.fulfill({ status: 404 })
        }
        if (url.pathname.startsWith("/demo/")) {
          const file = path.join(root, "public", url.pathname)
          if (fs.existsSync(file)) return route.fulfill({ path: file })
          return route.abort()
        }
        if (route.request().isNavigationRequest()) return route.fulfill({
          contentType: "text/html", body: `<!doctype html><html lang="en"><link rel="stylesheet" href="/src/components/keyframery/keyframery.css"><body>${body}</body></html>`,
        })
        const file = path.join(dir, url.pathname)
        if (allowed.has(url.pathname) && fs.existsSync(file)) return route.fulfill({ path: file })
        fail("Missing asset " + url.pathname)
        return route.abort()
      })

      for (const [i, { slug, code, file }] of examples.entries()) {
        if (i && i % 50 === 0) console.log(`${engine}: checked ${i} of ${examples.length} examples`)
        current = slug + "/" + file
        select(slug)
        body = code
        try {
          await page.goto("https://web.local/" + slug)
          await page.waitForFunction(() => !!document.querySelector("[data-kf-element] > *"))
          if (current === "avatar/02-fallback.tsx") await page.getByText("SP", { exact: true }).waitFor()
          if (file !== "usage.tsx") continue
          if (slug === "tabs") {
            const first = page.getByRole("tab", { name: "Account" })
            assert.ok(await first.evaluate(el => parseFloat(getComputedStyle(el).borderRadius) > 0))
            await page.evaluate(() => document.querySelector("kf-tabs").addEventListener("valuechange", event => {
              document.body.dataset.value = event.detail.value
            }))
            await first.press("ArrowRight")
            await page.getByRole("tab", { name: "Password", selected: true }).waitFor()
            assert.equal(await page.locator("body").getAttribute("data-value"), "password")
          } else if (slug === "button") {
            const button = page.getByRole("button", { name: "Save changes" })
            await page.evaluate(() => document.querySelector("kf-button").setAttribute("disabled", ""))
            await page.waitForFunction(() => document.querySelector("button")?.matches(":disabled,[aria-disabled=true]"))
            await page.evaluate(async () => {
              const el = document.querySelector("kf-button")
              el.remove()
              await Promise.resolve()
              el.removeAttribute("disabled")
              el.props = { variant: "ghost" }
              document.body.append(el)
            })
            await button.waitFor()
            assert.ok(await button.isEnabled())
          } else if (slug === "dialog") {
            await page.getByRole("button", { name: "Open" }).click()
            await page.getByRole("dialog").waitFor()
            await page.keyboard.press("Escape")
            await page.getByRole("dialog").waitFor({ state: "hidden" })
          }
        } catch (error) { fail(error.message.slice(0, 260)) }
      }
      select("card", "button")
      for (const first of ["card", "button"]) {
        current = "nested, " + first + " first"
        body = "<kf-card><kf-card-content><kf-button>Save</kf-button></kf-card-content></kf-card>"
        await page.goto("https://web.local/nested")
        const load = slug => page.evaluate(name => import("/src/components/keyframery/" + name + ".js").then(() => {}), slug)
        await load(first)
        await page.locator(first === "card" ? '[data-slot="card-content"]' : "button").waitFor()
        await load(first === "card" ? "button" : "card")
        await page.locator('[data-slot="card-content"]').getByRole("button", { name: "Save" }).waitFor()
        assert.equal(await page.locator("button").count(), 1)
      }
      for (const { slug } of templates) {
        current = slug
        select(slug)
        body = `<script type="module" src="/src/components/keyframery/${slug}.js"></script><kf-${slug} base-path="/admin"></kf-${slug}>`
        try {
          await page.goto("https://web.local/admin")
          if (slug === "round") {
            const handle = page.locator(".rnd-ring-handle").first()
            const before = await handle.getAttribute("aria-valuenow")
            await handle.press("ArrowRight")
            assert.notEqual(await handle.getAttribute("aria-valuenow"), before)
          } else {
            if (slug === "frontdesk") await page.getByText("CRM", { exact: true }).first().click()
            const link = slug === "backroom" ? "Orders" : "Deals"
            await page.getByText(link, { exact: true }).first().click()
            await page.getByText(slug === "backroom" ? "Create order" : "Create deal", { exact: true }).first().waitFor()
          }
        } catch (error) { fail(error.message.slice(0, 260)) }
      }
      console.log(`${engine}: exercised ${slugs.length} components, ${examples.length} examples and ${templates.length} templates`)
    } finally {
      process.chdir(root)
      await page.close()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
} finally { await browser.close() }
assert.equal(failures.length, 0, "Web Components browser failures")
