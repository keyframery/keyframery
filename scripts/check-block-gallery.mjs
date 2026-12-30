// Run against the local Next site after generating the block packages.
import assert from "node:assert/strict"
import { chromium } from "playwright-core"
import { blockCategories, blocks } from "../site/lib/blocks.ts"

const origin = "http://localhost:" + (process.env.KF_SITE_PORT || 4640)
const browser = await chromium.launch({ channel: "chrome" })
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 }, colorScheme: "light",
    permissions: ["clipboard-write", "clipboard-read"],
  })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("response", response => {
    if (response.status() >= 400 && response.url().startsWith(origin + "/r/")) errors.push(response.url())
  })
  await page.addInitScript(() => localStorage.setItem("kf-star-prompt", "dismissed"))
  await page.goto(origin + "/blocks")
  assert.equal(page.url(), origin + "/docs/blocks")
  const tiles = page.locator(".kb-tile")
  assert.deepEqual(await tiles.evaluateAll(links => links.map(link => link.pathname)), blocks.map(b => "/docs/blocks/" + b.slug))
  for (const tile of await tiles.all()) {
    await tile.scrollIntoViewIfNeeded()
    await tile.frameLocator("iframe").locator("main > *").first().waitFor()
    await tile.hover()
    const scale = () => tile.locator("iframe").evaluate(frame => getComputedStyle(frame).scale)
    assert.equal(await scale(), "none", "Card previews should stay still on hover")
    await page.mouse.down()
    assert.equal(await scale(), "none", "Pressing a preview should not resize it")
    await page.mouse.move(0, 0)
    await page.mouse.up()
  }

  assert.deepEqual(await tiles.locator("small").allInnerTexts(), blocks.map(b => b.category))
  const boxes = await tiles.evaluateAll(cards => cards.map(card => card.getBoundingClientRect().toJSON()))
  const row = await page.locator(".kb-cards").evaluate(grid => grid.clientWidth)
  assert.ok(boxes.every(box => box.width < row * .6), "No card may fill the row")
  assert.equal(boxes[0].top, boxes[1].top)
  // One category needs no filters. They appear with the second.
  assert.equal(await page.locator(".kb-filters").count(), blockCategories.length > 1 ? 1 : 0)
  await tiles.filter({ hasText: "Waitlist ticket" }).click()
  const demo = page.locator(".kb-stage")
  const phase = name => demo.locator(`.kf-waitlist[data-phase="${name}"]`)
  const choose = async (key, name) => {
    await page.locator(`[data-control="${key}"]`).click()
    await page.getByRole("option", { name, exact: true }).click()
  }
  const agent = page.getByRole("switch", { name: "Agent view for waitlist" })
  const inspector = page.locator("[data-agent-inspector]")
  await phase("open").waitFor()
  await agent.click()
  for (const framework of ["React", "Solid", "Svelte", "Web Components", "Vue"]) {
    if (framework !== "React") await choose("framework", framework)
    await page.locator(`.kb-stage[data-framework="${framework}"] .kf-waitlist`).waitFor()
    await demo.locator(".wl-email").fill("ada@lovelace.dev")
    await inspector.getByRole("button", { name: "Join", exact: true }).click()
    await phase("joined").waitFor()
    await inspector.getByRole("button", { name: "Reset", exact: true }).click()
    await phase("open").waitFor()
  }
  await agent.click()
  const styles = page.locator(".kf-play-motion")
  for (const preset of ["Calm", "Springy", "Snappy", "Subtle", "Playful"]) {
    await styles.getByText(preset, { exact: true }).first().click()
    await page.locator(`html[data-motion="${preset.toLowerCase()}"]`).waitFor({ state: "attached" })
  }
  await choose("engine", "Motion")
  await demo.locator('[data-kf-engine="motion"] .wl-email').fill("ada@lovelace.dev")
  await demo.locator(".wl-join").click()
  await phase("joined").waitFor()
  await page.getByRole("button", { name: "Mobile", exact: true }).click()
  await phase("joined").waitFor()
  await page.getByRole("button", { name: "Replay the demo" }).click()
  await phase("open").waitFor()
  await page.getByRole("button", { name: "Desktop", exact: true }).click()
  await page.getByRole("button", { name: "Full screen", exact: true }).click()
  await choose("locale", "العربية")
  await demo.locator('[lang="ar"][dir="rtl"] .wl-join').waitFor()
  assert.match(await demo.innerText(), /\p{Script=Arabic}/u)
  await page.getByRole("button", { name: "Exit full screen" }).click()
  await page.getByRole("radio", { name: "Code", exact: true }).click()
  const sample = await page.locator("[data-preview-code]").innerText()
  assert.match(sample, /Waitlist\.vue/)
  assert.match(sample, /data-motion="playful"/)
  assert.match(sample, /lang="ar"/)
  assert.match(sample, /dir="rtl"/)
  await page.getByRole("button", { name: "Copy prompt", exact: true }).click()
  const prompt = await page.evaluate(() => navigator.clipboard.readText())
  assert.ok(prompt.includes(origin + "/docs/blocks/waitlist.mdx"))
  assert.match(prompt, /block-waitlist-motion\.json/)
  assert.match(prompt, /dir="rtl"/)
  await page.locator(".ig-tabs button").first().waitFor()
  assert.match(await page.locator(".ig-tabs button").first().innerText(), /\.vue$/)
  await page.getByRole("button", { name: "Copy command" }).first().click()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()),
    "npx shadcn-vue@latest add " + origin + "/r/vue/block-waitlist-motion.json")
  const [download] = await Promise.all([
    page.waitForEvent("download"), page.locator(".ig-source a[download]").click(),
  ])
  assert.equal(download.suggestedFilename(), "waitlist-motion.tar.gz")
  assert.equal(await download.failure(), null)
  for (const width of [320, 390, 640, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    await page.waitForFunction(() => document.documentElement.scrollWidth === innerWidth &&
      [...document.querySelectorAll(".kf-doc-nav")].every(el => el.scrollWidth <= el.clientWidth))
  }
  assert.deepEqual(errors, [])
  console.log("Verified the gallery, agent view, preview settings, source, download and layout.")
} finally {
  await browser.close()
}
