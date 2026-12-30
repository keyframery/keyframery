// Run after pnpm blocks against the local site. Exercise the actual framework bundles.
import assert from "node:assert/strict"
import { chromium } from "playwright-core"
import { blocks } from "../site/lib/blocks.ts"

// Inspect a real animated element in each generated preview. Changing the
// preset in place should update its timing without remounting the component.
async function verifyMotionStyles(page, slug) {
  const parts = {
    "in-common": ".ic-primary",
    "photo-brief": ".pb-primary",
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
    case "in-common": {
      const rows = () => page.locator(".ic-row").evaluateAll(els => els.filter(el => getComputedStyle(el).visibility === "visible").map(el => el.querySelector(".ic-id").textContent))
      const settled = () => page.locator(".ic-list[data-ready]:not([data-moving])").waitFor()
      const press = async name => { await page.locator(".ic-row[data-live]").getByRole("button", { name, exact: true }).first().click(); await settled() }
      await page.locator(".ic-row[data-live] .ic-name").first().waitFor()
      await settled()
      assert.deepEqual(await rows(), ["TRN-218", "TRN-221", "TRN-216", "TRN-196"])
      const height = await page.evaluate(() => document.documentElement.scrollHeight)
      await press("Show all by priority: High")
      assert.deepEqual(await rows(), ["TRN-218", "TRN-221", "TRN-201"])
      assert.equal(await page.locator(".ic-ending").innerText(), "high priorities.")
      assert.equal(await page.locator(".ic-foot [role=status]").innerText(), "3 of 12 share this priority.")
      assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), height, "The page moved")
      // Three presses inside one move end on the last one
      for (const pick of ["owner:al", "type:feature", "priority:medium"]) {
        await page.locator(`[data-pick="${pick}"]`).first().evaluate(el => el.click())
        await page.waitForTimeout(70)
      }
      await settled()
      assert.deepEqual(await rows(), ["TRN-214", "TRN-207", "TRN-211", "TRN-196"])
      // A press while the list is still closing must end with the right number, so the two pictures match
      const picture = async () => {
        // Away from the words, because pointing at one opens a gap
        await page.mouse.move(2, 2)
        await settled()
        return page.locator(".ic-paint").evaluate(el => el.toDataURL())
      }
      await button("Show all 12").click()
      await settled()
      await press("Show all by type: Bug")
      await press("Show all by priority: High")
      const calm = await picture()
      await press("Show all by type: Bug")
      await page.evaluate(async () => {
        document.querySelector(".ic-all").click()
        await new Promise(done => setTimeout(done, 200))
        document.querySelector('[data-pick="priority:high"]').click()
      })
      await settled()
      assert.ok(await picture() === calm, "An interrupted press left the wrong number")
      assert.equal(await page.locator(".ic-title").evaluate(el => el.textContent.startsWith("One list for high priorities.")), true, "The headline runs together")
      // The underline of a pressed word goes away with the pointer
      const word = page.locator('.ic-row[data-live] [data-pick="type:bug"]').first()
      await word.hover()
      await word.click()
      await page.mouse.move(2, 2)
      await settled()
      assert.equal(await page.locator(".ic-detail[data-hint]").count(), 0, "A word still looks pointed at")
      await button("Show all 12").focus()
      await page.keyboard.press("Enter")
      await page.locator(".ic-list:focus").waitFor()
      await settled()
      assert.equal((await rows()).length, 12)
      await page.keyboard.press("Tab")
      await page.keyboard.press("Enter")
      await settled()
      assert.deepEqual(await rows(), ["TRN-218", "TRN-221", "TRN-216", "TRN-196"])
      // The canvas follows a preset change, and comes back to the same picture
      const own = await picture()
      const preset = name => page.evaluate(async name => {
        document.documentElement.dataset.kfLook = name
        await new Promise(done => setTimeout(done, 120))
      }, name)
      await preset("night")
      assert.ok(await picture() !== own, "The canvas kept the old colors")
      await preset("stone")
      assert.ok(await picture() === own, "The canvas did not return to its first colors")
      await page.evaluate(() => delete document.documentElement.dataset.kfLook)
      // On a phone a whole row is one target
      await page.setViewportSize({ width: 358, height: 800 })
      await page.locator(".ic-list[data-narrow]").waitFor()
      await settled()
      // A class on the page is no reason to measure the words again, which browsers count as a layout shift
      const shift = await page.evaluate(async () => {
        const wait = () => new Promise(done => setTimeout(done, 200))
        let total = 0
        await wait()
        const watch = new PerformanceObserver(list => list.getEntries().forEach(entry => { total += entry.value }))
        watch.observe({ type: "layout-shift" })
        document.documentElement.classList.toggle("scrolled")
        await wait()
        document.documentElement.classList.toggle("scrolled")
        await wait()
        watch.disconnect()
        return total
      })
      assert.ok(shift < .01, `The hero shifted by ${shift} at rest`)
      await button("Show all 12").click()
      await settled()
      // The titles that stay are readable during the whole move
      const faintest = await page.evaluate(() => new Promise(done => {
        const rows = [...document.querySelectorAll(".ic-row")].filter(row => row.querySelector('[data-pick="type:bug"]')), start = performance.now()
        let low = 1
        rows[0].querySelector('[data-pick="type:bug"]').click()
        requestAnimationFrame(function look() {
          for (const row of rows) low = Math.min(low, getComputedStyle(row).visibility === "hidden" ? 0 : Number(getComputedStyle(row.querySelector(".ic-lead")).opacity))
          if (performance.now() - start < 2400) requestAnimationFrame(look)
          else done(low)
        })
      }))
      assert.ok(faintest > .9, `A title that stays faded to ${faintest}`)
      await settled()
      await button("Show all 12").click()
      await settled()
      const list = await page.locator(".ic-list").boundingBox()
      const lead = await page.locator('.ic-row:has-text("TRN-214") .ic-name').boundingBox()
      await page.mouse.click(list.x + 60, lead.y + lead.height / 2)
      await settled()
      assert.deepEqual(await rows(), ["TRN-214", "TRN-207", "TRN-220", "TRN-211", "TRN-201"])
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 358, "The hero widens the page")
      // Turned to a wide screen halfway, no title may stay cut
      await button("Show all 12").click()
      await settled()
      await page.evaluate(() => document.querySelector('[data-pick="type:bug"]').click())
      await page.waitForTimeout(240)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.locator(".ic-list:not([data-narrow])").waitFor()
      await settled()
      assert.deepEqual(await page.locator(".ic-lead").evaluateAll(els => els.map(el => getComputedStyle(el).clipPath).filter(clip => clip !== "none")), [], "A title is cut after a resize")
      assert.equal(await page.locator(".ic-list").count(), 1, "The copy used for measuring stayed on the page")
      break
    }
    case "photo-brief": {
      const photo = id => page.locator(`[data-photo="${id}"]`)
      const list = async () => page.locator('.pb-print[data-place="fan"]').evaluateAll(els => els.map(el => el.dataset.photo))
      const draft = async () => new URL(await page.locator(".pb-actions a").getAttribute("href")).searchParams.get("body")
      await photo("surf4").waitFor()
      await photo("surf4").press("Enter")
      await button("Cycling").click()
      await photo("road4").waitFor()
      await photo("road4").press("Space")
      await button("Review brief").click()
      await page.locator(".pb-tools").waitFor()
      await page.locator('.pb-print[data-photo="surf4"]:focus').waitFor()
      assert.deepEqual(await list(), ["surf4", "road4"])
      await page.locator(".pb-notes textarea").fill("Waves & speed")
      await photo("road4").press("ArrowLeft")
      await page.locator('.pb-print[data-photo="road4"][aria-pressed=true]').waitFor()
      assert.match(await draft(), /Lead · Cycling 03[\s\S]+2 · Surfing 03[\s\S]+Waves & speed/)
      await button("Move later").click()
      assert.deepEqual(await list(), ["surf4", "road4"])
      await page.waitForTimeout(620)
      const a = await photo("road4").boundingBox(), b = await photo("surf4").boundingBox()
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 9 })
      await page.mouse.up()
      await page.waitForTimeout(280)
      assert.deepEqual(await list(), ["road4", "surf4"])
      await button("Edit picks").click()
      await button("Review brief").click()
      assert.equal(await page.locator(".pb-notes textarea").inputValue(), "Waves & speed")
      await button("Remove").click()
      await button("Remove").click()
      await button("Cycling").waitFor()
      assert.equal((await list()).length, 5)
      break
    }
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
  await Promise.all(["react", "vue", "svelte", "solid", "web"].map(async framework => {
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
