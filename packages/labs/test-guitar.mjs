import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import { chromium } from "playwright-core"

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? "chrome" })
const cli = fileURLToPath(new URL("./bin/keyframery.mjs", import.meta.url))
const output = await mkdtemp(join(tmpdir(), "guitar-comparison-"))
// Chrome can round antialiased SVG edges differently across isolated browser contexts.
// Keep raw counts for diagnosis and allow at most 0.025% of pixels above two RGB levels.
async function comparePixels(page, left, right) {
  return page.evaluate(async sources => {
    const [a, b] = await Promise.all(sources.map(async source => {
      const image = new Image()
      image.src = "data:image/png;base64," + source
      await image.decode()
      return image
    }))
    if (a.width !== b.width || a.height !== b.height) return { match: false, reason: "different dimensions" }
    const ctx = new OffscreenCanvas(a.width, a.height).getContext("2d", { willReadFrequently: true })
    const pixels = image => {
      ctx.drawImage(image, 0, 0)
      return ctx.getImageData(0, 0, a.width, a.height).data
    }
    const r = pixels(a)
    const s = pixels(b)
    let peak = 0, changed = 0, aboveTwo = 0
    for (let i = 0; i < r.length; i += 4) {
      const delta = Math.max(Math.abs(r[i] - s[i]), Math.abs(r[i + 1] - s[i + 1]), Math.abs(r[i + 2] - s[i + 2]))
      if (delta) changed++
      if (delta > 2) aboveTwo++
      peak = Math.max(peak, delta)
    }
    return { changed, aboveTwo, peak, match: peak <= 24 && aboveTwo <= a.width * a.height * 0.00025 }
  }, [left.toString("base64"), right.toString("base64")])
}

const snapshots = new Map()
const differences = []
try {
  for (const renderer of ["react", "solid", "web"]) {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [cli, "guitar", ...(renderer === "react" ? [] : ["--" + renderer])],
      env: { ...process.env, KEYFRAMERY_NO_OPEN: "1" },
      stderr: "pipe",
    })
    const url = new Promise(resolve => transport.stderr.on("data", data => {
      const match = data.toString().match(/guitar page: (http:\/\/\S+)/)
      if (match) resolve(match[1])
    }))
    const client = new Client({ name: "guitar-check", version: "1" })
    const page = await browser.newPage({ reducedMotion: "reduce" })
    const errors = []
    page.on("pageerror", e => { errors.push(e.message); console.error(e.message) })
    page.setDefaultTimeout(10000)
    try {
      await client.connect(transport)
      await page.goto(await url)
      await page.getByText("Connected to your AI.", { exact: false }).waitFor()
      assert.equal(await page.locator("kf-guitar[data-kf-element]").count(), renderer === "web" ? 1 : 0)
      if (renderer === "web") await page.locator("kf-guitar").getByRole("img", { name: /Steel acoustic/ }).waitFor()
      const call = async (name, args = {}) => {
        const response = await client.callTool({ name, arguments: args })
        assert.ok(!response.isError, response.content[0].text)
        return JSON.parse(response.content[0].text)
      }
      assert.equal((await call("open_guitar")).soundOn, false)
      await page.evaluate(() => document.fonts.ready)
      // Compare the static end states. Web Audio and string motion are exercised separately below.
      const still = await page.addStyleTag({ content: "* { animation: none !important; transition: none !important }" })
      const compare = async id => {
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        await page.waitForTimeout(350)
        const options = { animations: "disabled", path: join(output, renderer + "-" + id + ".png") }
        const image = await page.screenshot({ fullPage: true, ...options })
        if (renderer === "react") snapshots.set(id, image)
        else if (!snapshots.get(id).equals(image)) {
          const result = await comparePixels(page, snapshots.get(id), image)
          console.log(id, result)
          if (!result.match || process.env.STRICT_PIXELS === "1") differences.push(id)
        }
      }
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 1100 })
        for (const dark of [true, false]) {
          await page.evaluate(enabled => document.documentElement.classList.toggle("dark", enabled), dark)
          await compare(width + (dark ? "-dark" : "-light"))
        }
      }
      await page.setViewportSize({ width: 1280, height: 1100 })
      await call("set_capo", { fret: 3 })
      await page.getByText("Fret 3", { exact: true }).first().waitFor({ state: "attached" })
      await page.getByRole("img", { name: /capo 3/ }).waitFor()
      await call("set_instrument", { instrument: "electric-clean" })
      await page.locator('image[href$="burst.webp"]').waitFor()
      await compare("electric-capo")
      await page.getByRole("combobox", { name: "Guitar", exact: true }).click()
      await page.getByRole("option").first().waitFor()
      await compare("open-select")
      await page.getByRole("option").first().click()
      await page.locator('image[href$="spruce.webp"]').waitFor()
      await page.getByRole("slider", { name: "Capo" }).press("ArrowRight")
      assert.equal((await call("guitar_settings")).capo, 4)
      await compare("focused-slider")
      await still.evaluate(el => el.remove())
      await page.getByText("Turn on sound").click()
      await page.getByText("Ready", { exact: true }).waitFor({ timeout: 15000 })
      const note = call("pluck", { string: 3, fret: 2 })
      await page.locator('path[fill-opacity="0.3"][d^="M"]').first().waitFor({ state: "attached" })
      const result = await note
      assert.equal(result.heard.notesPlanned, 1)
      assert.ok(result.heard.notesHeard > 0, result.heard.summary)
      console.log(renderer, result.heard.summary)
      await page.getByText("Pitch", { exact: true }).waitFor()
      assert.deepEqual(errors, [])
    } finally {
      await page.close()
      await client.close()
    }
  }
  assert.deepEqual(differences, [], "Guitar renderers differ. Compare PNGs in " + output)
  await rm(output, { recursive: true })
} finally {
  await browser.close()
}
