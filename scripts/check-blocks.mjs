// Run after pnpm blocks against the local site. Exercise the actual framework bundles.
import assert from "node:assert/strict"
import { chromium } from "playwright-core"
import { blocks } from "../site/lib/blocks.ts"

// Inspect a real animated element in each generated preview. Changing the
// preset in place should update its timing without remounting the component.
async function verifyMotionStyles(page, slug) {
  const parts = {
    waitlist: ".wl-done",
  }
  const timings = await page.locator(parts[slug]).first().evaluate(part => {
    const root = document.documentElement
    const initial = root.dataset.motion
    const durations = ["subtle", "calm", "springy", "snappy", "playful"].map(preset => {
      root.dataset.motion = preset
      const style = getComputedStyle(part)
      return [Number(style.getPropertyValue("--kf-speed")), parseFloat(style.transitionDuration), style.getPropertyValue("--ease-spring")]
    })
    root.dataset.motion = initial
    return durations
  })
  assert.deepEqual(timings.map(([speed]) => speed), [0.7, 1.35, 1, 0.6, 1.15])
  assert.equal(new Set(timings.map(([, , curve]) => curve)).size, 5)
  const base = timings[2][1]
  assert.ok(base > 0 && timings.every(([speed, duration]) => Math.abs(duration - speed * base) < 0.0001), "Preset timing mismatch on " + slug)
}

// Use the public controls, so broken state bindings in a generated view don't pass on appearance alone.
async function exercise(page, slug) {
  const button = name => page.getByRole("button", { name, exact: true })
  switch (slug) {
    case "waitlist": {
      const phase = name => page.locator(`.kf-waitlist[data-phase=${name}]`).waitFor()
      const pull = async distance => {
        const stub = await page.locator(".wl-stub").boundingBox(), x = stub.x + 150, y = stub.y + 75
        await page.mouse.move(x, y)
        await page.mouse.down()
        for (let i = 1; i <= 10; i++) await page.mouse.move(x + distance * i / 10, y + i)
        await page.mouse.up()
      }
      // Without an email it tears halfway, seals again and asks for one
      await pull(260)
      await page.getByText("Add your email first", { exact: true }).waitFor()
      await page.locator(".kf-waitlist:not([data-printed])").waitFor()
      await phase("open")
      await page.locator(".wl-email").fill("error@forma.dev")
      await button("Join the waitlist").click()
      await page.getByText("That didn’t go through. Try again.").waitFor()
      await page.locator(".wl-email").fill("ada@lovelace.dev")
      assert.equal(await page.locator(".wl-holder").innerText(), "ada@lovelace.dev")
      await page.locator(".kf-waitlist:not([data-printed])").waitFor()
      // Let go while the stub is still joined and nothing is sent
      await pull(90)
      await page.waitForTimeout(700)
      await page.locator(".kf-waitlist[data-phase=open]:not([data-printed])").waitFor()
      await pull(240)
      await phase("joined")
      await page.locator(".wl-done:focus").waitFor()
      await button("Use another email").click()
      await phase("open")
      assert.equal(await page.locator(".wl-email").inputValue(), "")
      // On a phone the stub that fell away must not leave the page wider than the screen
      await page.setViewportSize({ width: 358, height: 800 })
      await page.locator(".wl-email").fill("ada@lovelace.dev")
      await button("Join the waitlist").click()
      await page.locator(".wl-done:focus").waitFor()
      await page.locator(".kf-waitlist:not([data-wide])").waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 358, "The fallen stub widens the page")
      break
    }
  }
}

const origin = "http://localhost:" + (process.env.KF_SITE_PORT || 4640)
const selected = process.argv.slice(2)
const entries = selected.length ? blocks.filter(b => selected.includes(b.slug)) : blocks
assert.ok(entries.length && (!selected.length || entries.length === selected.length), "Unknown block slug")
const browser = await chromium.launch({ channel: "chrome" })
const errors = []
try {
  await Promise.all(["react", "vue", "svelte", "solid"].map(async framework => {
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    let label
    page.on("pageerror", e => errors.push(label + ": " + e.message))
    page.on("console", msg => { if (msg.type() === "error") errors.push(label + ": " + msg.text()) })
    for (const { slug } of entries) for (const engine of ["css", "motion"]) {
      const text = new Set()
      for (const [width, theme, lang] of [[1024, "light", "en"], [358, "dark", "ar"], [358, "light", "es"]]) {
        const query = new URLSearchParams({ slug, framework, engine, lang, theme, motion: "springy" })
        label = query.toString()
        try {
          await page.setViewportSize({ width, height: 800 })
          await page.emulateMedia({ reducedMotion: lang === "es" ? "reduce" : "no-preference" })
          await page.goto(origin + "/r/blocks/preview.html?" + query)
          await page.locator("main > *").first().waitFor()
          await page.evaluate(() => document.fonts.ready.then(() => true))
          const mount = await page.evaluate(() => ({
            width: document.documentElement.scrollWidth,
            text: document.querySelector("main").innerText.trim(),
            buttons: document.querySelectorAll("main button").length,
          }))
          assert.ok(mount.buttons && mount.text.length > 0, "Missing controls or empty mount")
          assert.ok(mount.width <= width + 1, "Horizontal overflow: " + mount.width + " > " + width)
          if (lang === "ar") assert.match(mount.text, /\p{Script=Arabic}/u)
          text.add(mount.text)
          if (lang === "en") {
            await verifyMotionStyles(page, slug)
            await exercise(page, slug)
          }
        } catch (error) {
          errors.push(label + ": " + error.message)
        }
      }
      if (text.size !== 3) errors.push([slug, framework, engine].join(" ") + ": expected three unique translations")
    }
    await page.close()
    console.log("Checked", entries.length, framework, "blocks in both engines, three locales and five motion styles")
  }))
} finally {
  await browser.close()
}
assert.deepEqual(errors, [])
