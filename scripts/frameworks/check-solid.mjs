/** Install the published file layout, bundle every documented usage and exercise both engines.
 * No live registry or network access is required. Run after building the Solid registry. */
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { chromium } from "playwright-core"
import { installSolid } from "../../packages/labs/bin/solid.mjs"

const root = path.resolve(import.meta.dirname, "../..")
const app = path.join(root, "frameworks/test/solid")
const dir = fs.mkdtempSync(path.join(app, "install-check-"))
const require = createRequire(path.join(app, "package.json"))
const { build } = await import(require.resolve("vite"))
const slugs = require(path.join(root, "site/lib/catalog.generated.json")).entries.map(e => e.slug)
const load = name => JSON.parse(fs.readFileSync(path.join(root, "public/r", name + ".json"), "utf8"))
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" })
const original = process.cwd()
try {
  process.chdir(dir)
  fs.copyFileSync(path.join(app, "package.json"), "package.json")
  await installSolid(["tabs", "--solid", "--no-install"], load)
  const tabs = "src/components/keyframery/tabs.tsx"
  const source = fs.readFileSync(tabs, "utf8")
  fs.appendFileSync(tabs, "// user's edit")
  await assert.rejects(installSolid(["tabs-motion", "--solid", "--no-install"], load), /Local changes/)
  fs.writeFileSync(tabs, source)
  await assert.rejects(installSolid(["bad", "--solid"], () => ({
    name: "bad", registryDependencies: [], dependencies: [], files: [{ target: "../bad.ts", content: "" }],
  })), /Invalid Solid registry target/)
  fs.writeFileSync("index.html", '<!doctype html><html lang="en" data-motion="springy"><body><div id="app"></div><script type="module" src="./main.tsx"></script></body></html>')
  fs.writeFileSync("app.css", '@import "tailwindcss" source(".");\n@import "./src/components/keyframery/keyframery.css";')
  fs.mkdirSync("examples")
  for (const slug of slugs) {
    const example = fs.readFileSync(path.join(root, "frameworks/bench/examples/solid", slug, "usage.tsx"), "utf8")
    fs.writeFileSync("examples/" + slug + ".tsx", example.replaceAll("@/components/keyframery/", "../src/components/keyframery/"))
  }
  fs.writeFileSync("main.tsx", `
    import "./app.css"
    import { render } from "@solidjs/web"
    const examples = import.meta.glob("./examples/*.tsx")
    const { default: Example } = await examples["./examples/" + location.search.slice(1) + ".tsx"]()
    render(() => <Example />, document.getElementById("app"))
    requestAnimationFrame(() => document.body.dataset.mounted = "true")
  `)
  for (const engine of ["css", "motion"]) {
    const motion = engine === "motion"
    const suffix = motion ? "-motion" : ""
    await installSolid(["all" + suffix, "--solid", "--no-install"], load)
    assert.equal(fs.readFileSync(tabs, "utf8").includes("moveRef"), motion)
    for (const slug of slugs) {
      assert.ok(fs.existsSync("src/components/keyframery/" + slug + ".tsx"), slug)
      const item = load("solid/" + slug + suffix)
      assert.ok(!item.dependencies.some(dep => dep.includes("react") || (!motion && dep.startsWith("motion@"))))
      assert.ok(item.registryDependencies.every(url => url.endsWith("/styles.json") || url.endsWith(suffix + ".json")))
    }
    const result = await build({
      root: dir, configFile: path.join(app, "vite.config.ts"), logLevel: "error",
      build: { write: false, target: "esnext", minify: false },
    })
    const assets = new Map(result.output.map(file => ["/" + file.fileName, file]))
    const context = await browser.newContext({ viewport: { width: 900, height: 700 } })
    await context.route("**/*", async route => {
      const url = new URL(route.request().url())
      const asset = assets.get(url.pathname)
      if (!asset || url.host !== "solid.test") return route.abort()
      const type = asset.fileName.split(".").at(-1)
      return route.fulfill({ contentType: ({ html: "text/html", js: "text/javascript", css: "text/css" })[type], body: asset.code ?? asset.source })
    })
    const failures = []
    const queue = [...slugs]
    await Promise.all(Array.from({ length: 4 }, async () => {
      const page = await context.newPage()
      page.setDefaultTimeout(4500)
      let slug
      page.on("pageerror", error => failures.push([slug, error.stack?.slice(0, 450)]))
      while ((slug = queue.shift())) {
        try {
          await page.goto("http://solid.test/index.html?" + slug)
          await page.waitForSelector("body[data-mounted]", { state: "attached" })
          if (slug === "tabs") {
            const tab = page.getByRole("tab").last()
            await tab.click()
            await page.locator('[role=tab][aria-selected=true]').last().waitFor()
            assert.equal(await tab.getAttribute("aria-selected"), "true")
            assert.equal(await tab.getAttribute("data-kf-engine"), motion ? "motion" : null)
          }
          if (slug === "switch") {
            const control = page.getByRole("switch").first()
            const checked = await control.getAttribute("aria-checked")
            await control.focus()
            await page.keyboard.press("Space")
            await page.locator('[role=switch][aria-checked="' + (checked !== "true") + '"]').first().waitFor()
          }
          await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
        } catch (error) { failures.push([slug, error.message.slice(0, 180)]) }
      }
    }))
    await context.close()
    console.log(engine, slugs.length, "usage examples,", failures.length, "errors")
    if (failures.length) {
      console.error(failures)
      process.exitCode = 1
    }
  }
} finally {
  await browser.close()
  process.chdir(original)
  fs.rmSync(dir, { recursive: true, force: true })
}
