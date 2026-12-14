/** Bundle each Solid template in the installed folder layout and exercise it in Chromium. */
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import os from "node:os"
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { installSolid } from "../../packages/labs/bin/solid.mjs"
import { chromium } from "playwright-core"

const root = path.resolve(import.meta.dirname, "../..")
const app = path.join(root, "frameworks/test/solid")
const require = createRequire(path.join(app, "package.json"))
const { build } = await import(require.resolve("vite"))
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" })
const requested = process.argv.slice(2)
const registry = fs.mkdtempSync(path.join(os.tmpdir(), "solid-templates-"))
try {
  execFileSync(process.execPath, [path.join(root, "scripts/frameworks/build-registry-solid.mjs"), registry])
  for (const item of requested.length ? requested : ["round", "backroom", "frontdesk", "round-motion", "backroom-motion", "frontdesk-motion"]) {
    const name = item.replace(/-motion$/, "")
    const dir = fs.mkdtempSync(path.join(app, "template-check-"))
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1360, height: 900 } })
    const errors = []
    page.on("pageerror", error => { errors.push(error.message); console.error(error) })
    page.setDefaultTimeout(10000)
    try {
      const cwd = process.cwd()
      try {
        process.chdir(dir)
        fs.copyFileSync(path.join(app, "package.json"), "package.json")
        await installSolid([item, "--solid", "--no-install"], key =>
          JSON.parse(fs.readFileSync(path.join(registry, path.basename(key) + ".json"), "utf8")))
      } finally {
        process.chdir(cwd)
      }
      if (process.env.CHECK_TYPES) {
        fs.writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({
          extends: "../tsconfig.json", compilerOptions: { strict: true, lib: ["DOM", "DOM.Iterable", "ESNext"] }, include: ["src"],
        }))
        fs.writeFileSync(path.join(dir, "src/css.d.ts"), 'declare module "*.css"')
        execFileSync(process.execPath, [path.join(root, "node_modules/typescript/bin/tsc"), "-p", dir], { stdio: "inherit" })
      }
      fs.writeFileSync(path.join(dir, "app.css"), '@import "tailwindcss" source(".");\n@import "./src/components/keyframery/keyframery.css";')
      fs.writeFileSync(path.join(dir, "main.tsx"), `import "./app.css"
import { render } from "@solidjs/web"
import Template from "./src/components/keyframery/${name}/${name}"
render(() => <Template ${name === "round" ? "" : 'askEndpoint="/api/ask"'} />, document.getElementById("app")!)`)
      fs.writeFileSync(path.join(dir, "index.html"), '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="app"></div><script type="module" src="./main.tsx"></script></body></html>')
      const result = await build({
        root: dir, configFile: path.join(app, "vite.config.ts"),
        resolve: { alias: { "@": dir } }, logLevel: "error", build: { minify: false, write: false },
      })
      const assets = new Map(result.output.map(file => ["/" + file.fileName, file]))
      let asked = 0
      await page.route("**/*", async route => {
        const url = new URL(route.request().url())
        if (url.pathname === "/api/ask") {
          const payload = route.request().postDataJSON()
          assert.equal(payload.template, name)
          const first = asked++ === 0
          if (!first) {
            const latest = payload.messages.at(-1)
            assert.equal(latest.metadata.continuation, "sample")
            assert.ok(latest.parts[0].output.text.length)
            assert.ok(latest.parts[1].output.error.includes("Read-only"))
          }
          const chunks = first ? [
            { type: "tool-input-available", toolName: "snapshot", toolCallId: "observe", input: {} },
            { type: "tool-input-available", toolName: "act", toolCallId: "write", input: {} },
            { type: "finish", messageMetadata: { continuation: "sample" } },
          ] : [{ type: "text-delta", delta: "The dashboard is ready." }, { type: "finish" }]
          return route.fulfill({ contentType: "text/event-stream", body: chunks.map(chunk => "data: " + JSON.stringify(chunk) + "\n\n").join("") })
        }
        if (url.pathname.startsWith("/demo/")) {
          const local = path.join(root, "public", url.pathname)
          if (fs.existsSync(local)) return route.fulfill({ path: local })
        }
        const file = assets.get(url.pathname)
        if (!file) return route.abort()
        return route.fulfill({ body: file.code ?? file.source, contentType: url.pathname.endsWith(".js") ? "text/javascript" : url.pathname.endsWith(".css") ? "text/css" : "text/html" })
      })
      await page.goto("https://solid.local/index.html")
      await page.waitForSelector("#app > *")
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, item + ".png") })
      if (name === "round") {
        const handle = page.locator(".rnd-ring-handle").first()
        const before = await handle.getAttribute("aria-valuenow")
        await handle.press("ArrowRight")
        assert.notEqual(await handle.getAttribute("aria-valuenow"), before)
        const afterKey = await handle.getAttribute("aria-valuenow")
        const box = await handle.boundingBox()
        assert.ok(box)
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 45, { steps: 4 })
        await page.mouse.up()
        assert.notEqual(await handle.getAttribute("aria-valuenow"), afterKey)
        await page.locator(".rnd-seat").last().click()
        assert.equal(await page.locator(".rnd-ring-handle").count(), 5)
        await page.locator(".rnd-controls-even").click()
        assert.equal(await handle.getAttribute("aria-valuenow"), "20")
        await page.getByLabel("Euros", { exact: true }).click()
        assert.match(await page.locator(".rnd-ring-hub-total .rnd-sr").innerText(), /€/)
        await page.locator(".rnd-tab").last().click()
        assert.equal(await page.locator(".rnd-tab").last().getAttribute("aria-pressed"), "true")
        await page.getByRole("radio", { name: "Monthly", exact: true }).click()
        await page.getByText("Cancel whenever the trip is over").first().waitFor()
      }
      if (name === "backroom") {
        await page.getByText("Orders", { exact: true }).first().click()
        await page.getByText("Create order", { exact: true }).click()
        for (let i = 0; i < 3; i++) await page.getByText("Continue", { exact: true }).click()
        await page.getByRole("button", { name: "Create order" }).click()
        await page.getByRole("button", { name: "Mark as paid" }).click()
        await page.locator('[data-slot="toast-title"]').first().waitFor()
        await page.getByRole("button", { name: "Fulfil order" }).click()
        await page.getByLabel("Carrier").fill("Courier")
        await page.getByLabel("Tracking number").fill("SH1234")
        await page.getByRole("button", { name: "Confirm fulfil order" }).click()
        await page.getByText(/Courier SH1234/).first().waitFor()
        await page.getByRole("button", { name: "Refund" }).click()
        await page.getByLabel("Reason").fill("Damaged")
        await page.getByRole("button", { name: "Confirm refund" }).click()
        await page.getByText(/Damaged/).first().waitFor()
        await page.getByText("Dashboard", { exact: true }).first().click()
      }
      if (name === "frontdesk") {
        await page.getByRole("link", { name: "Deals", exact: true }).click()
        await page.getByRole("button", { name: "Board", exact: true }).click()
        await page.getByRole("button", { name: "View details", exact: true }).first().waitFor()
        await page.getByRole("button", { name: "List", exact: true }).click()
        await page.getByRole("button", { name: "Create deal" }).click()
        await page.getByLabel("Deal name").fill("Example clinic")
        await page.getByLabel("Value in dollars").fill("250")
        await page.getByLabel("Expected close").fill("2027-01-30")
        await page.getByRole("button", { name: "Create deal" }).click()
        await page.getByRole("button", { name: "Example clinic" }).click()
        await page.getByLabel("Name", { exact: true }).fill("Example clinic renewal")
        await page.getByRole("button", { name: "Save changes" }).click()
        await page.getByRole("button", { name: "Example clinic renewal" }).waitFor()
        await page.getByRole("link", { name: "Roles & permissions" }).click()
        await page.getByRole("button", { name: "Viewer", exact: true }).click()
        assert.equal(await page.getByRole("link", { name: "Invoices" }).count(), 0)
        await page.getByRole("button", { name: "Exit Viewer preview" }).click()
        await page.getByRole("link", { name: "Overview", exact: true }).click()
      }
      if (name !== "round") {
        const links = page.locator("aside nav a")
        for (const url of await links.evaluateAll(items => items.map(el => el.hash))) {
          if (!url || url === "#/sign-in") continue
          await page.evaluate(hash => { location.hash = hash }, url)
          await page.waitForFunction(hash => document.querySelector('aside a[aria-current="page"]')?.hash === hash, url)
          assert.equal(await page.getByText("Page not found").count(), 0, url)
        }
        await page.getByRole("link", { name: "Sign out", exact: true }).click()
        await page.getByLabel("Password", { exact: true }).fill(name === "backroom" ? "tideline-2026" : "larkspur-2026")
        await page.getByRole("button", { name: "Continue" }).click()
        await page.getByLabel("Sample code 246810").fill("246810")
        await page.getByRole("button", { name: "Verify", exact: true }).click()
        await page.locator("aside nav").waitFor()
        assert.equal(await page.locator("main").count(), 1)
        await page.getByRole("button", { name: "Ask", exact: true }).click()
        await page.getByLabel("Question", { exact: true }).fill("What changed?")
        await page.getByRole("button", { name: "Send question" }).click()
        await page.getByText("The dashboard is ready.").waitFor()
        assert.equal(asked, 2)
        await page.keyboard.press("Escape")
        await page.locator('[role="dialog"]').waitFor({ state: "hidden" })
        await page.keyboard.press("Control+k")
        await page.getByPlaceholder("Search…").fill(name === "backroom" ? "Tideline" : "Maya")
        await page.keyboard.press("Escape")
        await page.locator('[role="dialog"]').waitFor({ state: "hidden" })
      }
      await page.setViewportSize({ width: 390, height: 844 })
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(350)
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, item + "-mobile.png") })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
      if (name !== "round") {
        await page.getByRole("button", { name: "Open menu" }).click()
        await page.getByRole("dialog").getByRole("link", { name: "Appearance" }).click()
        await page.getByRole("button", { name: "Dark mode" }).click()
        await page.getByRole("button", { name: "Light mode" }).waitFor()
      } else {
        await page.emulateMedia({ reducedMotion: "no-preference" })
        await page.reload()
        await page.waitForSelector(".rnd[data-settled]")
      }
      assert.deepEqual(errors, [])
      console.log(`${item}: Solid build, interactions and mobile width passed`)
    } finally {
      await page.close()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
} finally {
  fs.rmSync(registry, { recursive: true, force: true })
  await browser.close()
}
