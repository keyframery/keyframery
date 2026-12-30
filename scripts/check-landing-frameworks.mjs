// Run against the site after building interaction previews.
import assert from "node:assert/strict"
import { chromium } from "playwright-core"

const origin = process.argv[2] ?? "http://localhost:4640"
const browser = await chromium.launch({ channel: "chrome" })
try {
  for (const [width, height] of [[1440, 900], [1024, 800], [390, 844], [320, 780]]) {
    const page = await browser.newPage({
      viewport: { width, height }, reducedMotion: "reduce",
      permissions: ["clipboard-read", "clipboard-write"],
    })
    const errors = []
    page.on("pageerror", error => errors.push(error.message))
    await page.goto(origin)
    await page.evaluate(() => document.fonts.ready)
    const reel = page.locator(".lp-reel")
    const command = reel.locator("code")
    const radios = reel.getByRole("radio")
    await reel.locator('[data-slot="segmented-control-indicator"]').waitFor()
    await radios.first().focus()
    for (const flag of ["react", "vue", "svelte", "solid", "web"]) {
      if (flag !== "react") await page.keyboard.press("ArrowRight")
      assert.equal(await command.textContent(), `npx keyframery add block-photo-brief --${flag}`)
      assert.ok(await command.evaluate(el => el.scrollWidth <= el.clientWidth))
      // The animated key contains a clipped copy of each icon. Both layers must line up.
      const aligned = await reel.evaluate(el => {
        const items = [...el.querySelectorAll('[role="radio"]')]
        const i = items.indexOf(document.activeElement)
        if (i < 0 || items[i].getAttribute("aria-checked") !== "true") return false
        const icon = items[i].querySelector("svg").getBoundingClientRect()
        const copy = el.querySelectorAll('[data-slot="segmented-control-item-copy"] svg')[i].getBoundingClientRect()
        return Math.abs(icon.x - copy.x) < 1 && Math.abs(icon.y - copy.y) < 1
      })
      assert.ok(aligned, `Selected ${flag} icon at ${width}px`)
    }
    const stops = await reel.locator(".lp-reel-frames button").evaluateAll(buttons => buttons.map(b => b.getAttribute("title")))
    assert.equal(stops.length, 12)
    assert.deepEqual(stops.slice(0, 3), ["Photo Brief", "Waitlist ticket", "Orbit Copy"])
    assert.equal(stops.at(-1), "Ribbon Gallery")
    await reel.getByRole("button", { name: "Show Waitlist ticket" }).click()
    assert.equal(await command.textContent(), "npx keyframery add block-waitlist --web")
    await reel.getByRole("button", { name: "Show Orbit Copy" }).click()
    await reel.locator(".lp-reel-copy").click()
    await reel.getByRole("status").filter({ hasText: "Copied" }).waitFor({ state: "attached" })
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "npx keyframery add orbit-copy --web")
    await reel.getByRole("button", { name: "Show Agent Pointer" }).click()
    assert.equal(await command.textContent(), "npx keyframery add agent-pointer --web")

    const stage = page.locator(".lp-fw")
    await stage.getByRole("radio", { name: "Web Components" }).click()
    const demo = stage.locator("kf-elastic-feedback")
    await demo.getByRole("button", { name: "Great" }).click()
    await demo.getByRole("button", { name: "Send feedback" }).click()
    await demo.getByRole("button", { name: /Undo Great feedback/ }).waitFor()
    assert.equal(await stage.locator("code").textContent(), "npx keyframery add elastic-feedback --web")
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(`Landing at ${width}px passed keyboard, icon alignment, copy and Web Components feedback`)
  }
} finally {
  await browser.close()
}
