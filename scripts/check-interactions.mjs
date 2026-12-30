// Run against the local docs server. Exercise real framework builds, not screenshots.
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { gunzipSync } from "node:zlib"
import { chromium } from "playwright-core"
import { interactionPath, interactions } from "../site/lib/interactions.ts"
import { SITE } from "../site/lib/shared.ts"

const origin = "http://localhost:" + (process.env.KF_SITE_PORT || 4640)
const frameworks = ["React", "Vue", "Svelte", "Solid", "Web Components"]
const browser = await chromium.launch({ channel: "chrome" })
const context = await browser.newContext({
  reducedMotion: "reduce", viewport: { width: 1360, height: 960 }, permissions: ["clipboard-read", "clipboard-write"],
})
await context.addInitScript(() => localStorage.setItem("kf-star-prompt", "dismissed"))
const page = await context.newPage()
const errors = []
page.on("pageerror", (e) => errors.push(e.message))
page.on("response", (r) => {
  if (r.status() >= 400 && /\/(?:(?:r\/)?interactions|demo)\//.test(r.url())) errors.push(r.url() + " returned " + r.status())
})
page.setDefaultTimeout(20000)
const stage = page.locator(".ig-stage")
const slot = (query) => stage.locator(query)
const click = (query) => slot(query).first().click()
const text = (query) => slot(query).first().innerText()
const has = (query) => slot(query).first().waitFor({ state: "attached" })
const clipboard = () => page.evaluate(() => navigator.clipboard.readText())

async function download(button, filename) {
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()])
  try {
    assert.match(file.suggestedFilename(), filename)
    assert.equal(await file.failure(), null)
    return await readFile(await file.path())
  } finally {
    await file.delete()
  }
}

async function drag(query, dx, dy) {
  const target = slot(query)
  await target.hover()
  const box = await target.boundingBox()
  await page.mouse.down()
  try {
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 8 })
  } finally {
    await page.mouse.up()
  }
}

async function exercise(slug) {
  switch (slug) {
    case "orbit-copy": {
      await slot(".oc-main").hover()
      await has(".oc-toggle[aria-expanded=true]")
      await click(".oc-key[data-format=md]")
      await has(".kf-orbit-copy[data-copied=md]")
      const markdown = await clipboard()
      assert.equal(markdown, "[Keyframery](<https://keyframery.com>)")
      assert.equal(await text(".oc-output"), markdown)
      break
    }
    case "ribbon-gallery": {
      const first = await text(".rg-title strong")
      await drag(".rg-belt", 0, 94)
      await has(".kf-ribbon-gallery[data-comparing] .rg-belt[aria-valuenow='2']")
      assert.equal((await text(".rg-pinned")).trim(), first)
      await slot(".rg-belt").press("ArrowRight")
      await has(".rg-belt[aria-valuenow='3']")
      assert.notEqual(await text(".rg-title strong"), first)
      await click(".rg-compare")
      await has(".rg-compare[aria-pressed=false]")
      break
    }
    case "rewind-send": {
      const draft = "I’ll meet you at six."
      await page.emulateMedia({ reducedMotion: "no-preference" })
      try {
        await slot(".rw-field").fill(draft)
        await click(".rw-send")
        await has(".kf-rewind-send[data-phase=queued] .rw-wave span")
        assert.equal(await slot(".rw-wave").textContent(), draft.replaceAll(" ", ""))
        await click(".rw-undo")
        await has(".kf-rewind-send[data-phase=editing]:not([data-sent])")
        assert.equal(await slot(".rw-field").inputValue(), draft)
      } finally {
        await page.emulateMedia({ reducedMotion: "reduce" })
      }
      break
    }
    case "daylight-dial": {
      await has(".kf-daylight-dial:not([data-loading])")
      // Replaying on an unchanged viewport must still initialize both sky bitmaps.
      await playground.getByRole("button", { name: "Replay the demo" }).click()
      await has(".dd-sky[data-light-a]:not([data-light-b])")
      const skies = await slot(".dd-sky").evaluate(canvas => {
        const context = canvas.getContext("2d")
        const light = x => context.getImageData(canvas.width * x, canvas.height * .09, 1, 1).data[0]
        return [light(.18), light(.86)]
      })
      assert.ok(skies[0] > skies[1] + 50, "Expected morning in New York and night in Tokyo")
      assert.equal(await slot(".dd-first select option").count(), 170)
      await click(".dd-first select")
      await slot(".dd-search").fill("kathmandu")
      await slot(".dd-search").press("Enter")
      await has(".dd-first:has-text('Kathmandu')")
      await slot(".dd-first select").selectOption("LON")
      await slot(".dd-second select").selectOption("BOM")
      await slot(".dd-date input").fill("2030-01-03")
      await slot(".dd-duration select").selectOption("45")
      await slot(".dd-dial").press("Home")
      await slot(".dd-dial").press("ArrowRight")
      await has(".dd-dial[aria-valuenow='15']")
      assert.match(await slot(".dd-dial").getAttribute("aria-valuetext"), /London .*12:15 AM.*Mumbai .*5:45 AM/)
      const event = await download(slot(".dd-save"), /^LON-BOM-2030-01-03\.ics$/)
      assert.match(event.toString(), /BEGIN:VEVENT[\s\S]*DTSTART:20300103T001500Z\r\nDTEND:20300103T010000Z\r\nSUMMARY:London and Mumbai meeting\r\nEND:VEVENT/)
      break
    }
    case "prism-picker": {
      const ink = slot(".pr-loupe[data-kind=ink]")
      const before = await ink.getAttribute("aria-valuetext")
      await ink.press("Shift+ArrowRight")
      assert.notEqual(await ink.getAttribute("aria-valuetext"), before)
      const colors = slot(".pr-values span")
      const [fg, bg] = await colors.allTextContents()
      await click(".pr-swap")
      assert.deepEqual(await colors.allTextContents(), [bg, fg])
      await click(".pr-copy")
      await has(".pr-note:has-text('CSS copied')")
      assert.equal(await clipboard(), "color: " + bg.toLowerCase() + ";\nbackground-color: " + fg.toLowerCase() + ";")
      break
    }
    case "walk-filter": {
      assert.equal(await slot(".wf-cafe[data-reachable]").count(), 4)
      await slot(".wf-range").press("Home")
      await has(".wf-range[aria-valuetext='3 minute walk']")
      assert.equal(await slot(".wf-cafe[data-reachable]").count(), 1)
      await click(".wf-cafe[data-cafe=luma]")
      await has(".wf-range[aria-valuetext='15 minute walk']")
      assert.equal(await slot(".wf-cafe[data-reachable]").count(), 6)
      await click(".wf-cafe[data-cafe=moss]")
      await has(".wf-cafe[data-cafe=moss][aria-pressed=true]")
      await has(".wf-route[data-muted]")
      break
    }
    case "gravity-bag": {
      const cart = await slot(".kf-gravity-bag").evaluateHandle(el => {
        const events = []
        el.addEventListener("gravity-bag:change", e => events.push(e.detail))
        return events
      })
      for (const flavor of ["melon", "yuzu", "berry"]) await click(".gb-offer[data-flavor=" + flavor + "]")
      await has(".kf-gravity-bag[data-count='3']")
      await click(".gb-packed[data-item=yuzu]")
      await has(".kf-gravity-bag[data-count='2']")
      assert.match(await text(".gb-tally"), /\$9\.00/)
      assert.deepEqual((await cart.jsonValue()).at(-1), { action: "remove", id: "yuzu", items: ["melon", "berry"], totalCents: 900 })
      await slot(".gb-bag").press("Enter")
      await has(".kf-gravity-bag[data-count='1']")
      assert.equal(await slot(".gb-packed[data-item]").getAttribute("data-item"), "melon")
      await cart.dispose()
      break
    }
    case "sound-field": {
      const field = slot(".sf-field")
      const start = await field.getAttribute("aria-valuetext")
      await field.press("ArrowUp")
      assert.match(await field.getAttribute("aria-valuetext"), /Rain 45%/)
      await field.press("Home")
      await click(".sf-source[data-source=waves]")
      await has(".sf-source[data-source=waves][aria-pressed=true]")
      await click(".sf-source[data-source=waves]")
      assert.equal(await field.getAttribute("aria-valuetext"), start)
      await click(".sf-play")
      await has(".kf-sound-field[data-playing]")
      await click(".sf-play")
      await has(".sf-play[aria-pressed=false]")
      break
    }
    case "elastic-feedback": {
      await slot(".ef-handle").press("End")
      await slot(".ef-priority").selectOption("High")
      await has(".ef-handle[aria-valuetext='Great, High importance']")
      const feedback = await slot(".kf-elastic-feedback").evaluateHandle(el => {
        const events = []
        el.addEventListener("keyframery:feedback", e => events.push(e.detail))
        return events
      })
      await click(".ef-action")
      await has(".kf-elastic-feedback[data-saved]")
      await click(".ef-action")
      await has(".kf-elastic-feedback:not([data-saved])")
      const reaction = { rating: 5, importance: 3 }
      assert.deepEqual(await feedback.jsonValue(), [
        { action: "save", value: reaction, previous: null },
        { action: "undo", value: null, previous: reaction },
      ])
      await feedback.dispose()
      break
    }
    case "variable-wave": {
      await slot(".vw-edit").fill("Swirl")
      await click(".vw-replay")
      const html = (await download(slot(".vw-export"), /\.html$/)).toString()
      assert.match(html, /@keyframes\s+/)
      const word = await page.evaluate(source => new DOMParser().parseFromString(source, "text/html").body.textContent, html)
      assert.match(word.replace(/\s/g, ""), /Swirl/i)
      break
    }
    case "shortcut-stage": {
      const selected = await slot(".kf-shortcut-stage").evaluateHandle(el => {
        const items = []
        el.addEventListener("shortcutselect", e => {
          e.preventDefault()
          items.push(e.detail)
        })
        return items
      })
      await click(".ss-shift")
      await has(".kf-shortcut-stage[data-open]")
      await slot(".ss-input").fill("motion engine")
      await has(".ss-result[aria-selected=true]:has-text('Motion engine')")
      await slot(".ss-input").press("Enter")
      assert.match((await selected.jsonValue())[0].href, /\/docs\/motion-engine$/)
      await selected.dispose()
      await has(".kf-shortcut-stage:not([data-open])")
      await slot(".ss-shift").press("Shift+Slash")
      await has(".kf-shortcut-stage[data-open]")
      await slot(".ss-input").press("Escape")
      await has(".kf-shortcut-stage:not([data-open])")
      break
    }
    case "signal-square": {
      const field = slot(".sq-field")
      await field.fill("javascript:alert(1)")
      await has(".sq-save:disabled")
      await field.fill("https://keyframery.com/docs/interactions")
      await field.press("Enter")
      const png = await download(slot(".sq-save"), /signal-square\.png$/)
      assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a")
      assert.equal(png.readUInt32BE(16), png.readUInt32BE(20))
      await click(".sq-copy")
      await has(".sq-note:has-text('QR image copied')")
      assert.ok(await page.evaluate(async () => (await navigator.clipboard.read())[0].types.includes("image/png")))
      break
    }
    default: throw new Error("No workflow for " + slug)
  }
}

const radio = (target, name) => target.getByRole("radio", { name, exact: true })
const engines = ["CSS", "Motion"]
const install = page.locator(".kf-install:not(.ig-source)")
const files = page.locator(".ig-source")
const playground = page.locator("#preview.kf-playground")

async function checkSources(framework, slug, motion) {
  const id = framework + "/" + slug + (motion ? "-motion" : "")
  const source = files.locator("a[download][href$='/" + id + ".tar.gz']")
  await source.waitFor()
  await files.scrollIntoViewIfNeeded()
  const { files: expected } = JSON.parse(await readFile("public/r/interactions/" + id + ".json", "utf8"))
  const bytes = await download(source, /\.tar\.gz$/)
  const archive = bytes.readUInt16BE(0) === 0x1f8b ? gunzipSync(bytes) : bytes
  assert.equal(archive.toString("ascii", 257, 262), "ustar")
  for (const { name, content } of expected) {
    assert.ok(archive.includes(slug + "/" + name) && archive.includes(content), "Unexpected archive contents for " + id + " " + name)
    const tab = files.getByRole("button", { name, exact: true })
    await tab.click()
    const pre = files.locator("pre")
    await pre.locator("code span[style]").first().waitFor({ state: "attached" })
    const rendered = await pre.evaluate(el => ({
      text: el.textContent,
      colors: new Set(Array.from(el.querySelectorAll("span[style]"), span => getComputedStyle(span).color)).size,
    }))
    if (rendered.text.trimEnd() !== content.trimEnd()) {
      const i = [...content].findIndex((_, n) => content[n] !== rendered.text[n])
      throw new Error(id + " " + name + " differs at " + i + " " + JSON.stringify([content.slice(i, i + 48), rendered.text.slice(i, i + 48)]))
    }
    assert.ok(rendered.colors >= 3, "Uncolored " + id + " " + name)
  }
}

try {
  await page.goto(origin + "/docs/interactions")
  await page.locator(".ig-start").waitFor()
  assert.equal(await page.locator(".ig-study").count(), 12)
  assert.equal(interactions.length, 12)
  await page.locator(".ig-start").click()
  let verified = 0
  for (const [index, { slug }] of interactions.entries()) {
    await page.waitForURL(origin + interactionPath(slug))
    await stage.locator(".kf-" + slug).waitFor()
    assert.equal(await playground.locator(".kf-play-motion").getByRole("radio").count(), 5)
    const order = index % 2 ? frameworks.toReversed() : frameworks
    for (const name of order) {
      const framework = name === "Web Components" ? "web" : name.toLowerCase()
      const width = { react: 1360, vue: 390, svelte: 1024, solid: 360, web: 768 }[framework]
      await page.setViewportSize({ width, height: 960 })
      await radio(install, name).click()
      for (const engine of engines) {
        const motion = engine === "Motion"
        const label = [slug, name, engine, width].join(" ")
        try {
          await radio(install, engine).click()
          await page.locator(".ig-stage[data-engine=" + engine.toLowerCase() + "][data-framework=" + framework + "] .kf-" + slug +
            (motion ? "[data-kf-engine=motion]" : ":not([data-kf-engine])")).waitFor()
          await page.evaluate(async dark => {
            document.documentElement.classList.toggle("dark", dark)
            await document.fonts.ready
          }, motion)
          const id = framework + "/" + slug + (motion ? "-motion" : "")
          const registry = framework === "web"
            ? "npx keyframery add " + slug + " --web" + (motion ? " --motion" : "")
            : SITE + "/r/interactions/install/" + id + ".json"
          await install.locator(".kf-install-line").filter({ hasText: registry }).waitFor()
          await playground.getByRole("button", { name: "Copy prompt" }).click()
          const prompt = await clipboard()
          assert.ok(prompt.includes(registry) && prompt.includes(SITE + interactionPath(slug) + ".mdx"))
          assert.doesNotMatch(prompt, /localhost|127\.0\.0\.1/)
          await radio(playground, "Code").click()
          await playground.locator("[data-preview-code] pre code span[style]").first().waitFor()
          assert.ok((await playground.locator("[data-preview-code] pre").textContent()).includes("/" + slug + "/"))
          await radio(playground, "Preview").click()
          await exercise(slug)
          await checkSources(framework, slug, motion)
          const offset = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
          assert.ok(offset <= 1, label + " overflows by " + offset + "px")
          assert.deepEqual(errors, [])
          console.log("OK", label)
          verified++
        } catch (error) {
          console.error("Failed", label, errors)
          throw error
        }
      }
    }
    await page.locator(".ig-next").click()
  }
  await page.waitForURL(origin + "/docs/interactions")
  assert.deepEqual(errors, [])
  assert.equal(verified, interactions.length * frameworks.length * engines.length)
  console.log("Verified all " + verified + " live previews, highlighted source files and matching downloads")
} finally {
  await browser.close()
}
