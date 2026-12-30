// Run against the site with node scripts/check-create.mjs [origin].
import assert from "node:assert/strict"
import { chromium } from "playwright-core"

const origin = process.argv[2] ?? "http://localhost:4640"
const browser = await chromium.launch({ channel: "chrome" })
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 830 }, reducedMotion: "reduce" })
    await page.goto(new URL("/create", origin).href)
    const installer = page.getByRole("combobox", { name: "Install with" })
    const command = page.locator("[data-preset-command]")
    if (width < 1024) await page.getByText("Customize", { exact: true }).first().click()
    for (const [framework, label] of [["react", "shadcn"], ["vue", "shadcn-vue"], ["svelte", "shadcn-svelte"], ["solid", "Solid CLI"], ["web", "Web Components"]]) {
      await installer.click()
      const menu = page.getByRole("listbox", { name: "Install with" })
      await menu.getByText(label, { exact: true }).click()
      for (const motion of [false, true]) {
        await page.locator('[aria-label="Motion engine"]').getByText(motion ? "Motion" : "CSS", { exact: true }).first().click()
        const before = await command.textContent()
        await page.getByRole("button", { name: "Randomize" }).click()
        const code = await page.locator("[data-preset-code]").textContent()
        const expected = framework === "react"
          ? `npx shadcn@latest add @keyframery/preset-${code}${motion ? " @keyframery/motion-engine" : ""}`
          : framework === "solid" || framework === "web"
            ? `npx keyframery add preset-${code} --${framework}${motion ? " --motion" : ""}`
            : `npx ${label}@latest add https://keyframery.com/r/${framework}/preset-${code}${motion ? "-motion" : ""}.json`
        assert.notEqual(await command.textContent(), before)
        assert.equal(await command.textContent(), expected)
        assert.equal(await installer.textContent(), "Install with" + label)
      }
      await page.getByRole("button", { name: "Reset", exact: true }).click()
      assert.equal(await installer.textContent(), "Install with" + label)
    }
    await page.reload()
    await page.locator("[data-preset-command]").filter({ hasText: "--web --motion" }).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    console.log(`Create at ${width}px: all installers, both engines, Randomize, Reset and reload passed`)
    await page.close()
  }
} finally {
  await browser.close()
}
