/* Run against the same Backroom routes in React and Svelte. Reports mismatches and saves reviewable PNGs. */
import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { isDeepStrictEqual } from "node:util"
import { chromium } from "playwright-core"
import { buildPayouts, customers, orders, products, reviews } from "../../src/templates/backroom/data.ts"

const [reference, candidate, output] = process.argv.slice(2)
assert.ok(reference && candidate && output, "Usage: node scripts/frameworks/backroom-parity.mjs <react-base-url> <svelte-base-url> <output-dir>")
const base = (url) => url.replace(/\/$/, "")
const threshold = Number(process.env.KF_BACKROOM_DIFF_THRESHOLD ?? 0.01)
const unfulfilled = orders.findLast((order) => order.status === "open" && order.fulfilment === "unfulfilled" && order.payment === "paid")
const order = "/orders/" + unfulfilled.number
const button = (page, name) => page.getByRole("button", { name, exact: true })

const selectedPages = [
  ["dashboard", "/"],
  ["analytics", "/?tab=analytics"],
  ["orders", "/orders"],
  ["order-detail", order],
  ["new-order-customer", "/orders/new"],
  ["invoice", order + "/invoice"],
  ["packing-slip", order + "/packing-slip"],
  ["bulk-packing-slips", "/orders/packing-slips?orders=" + unfulfilled.number + "," + (unfulfilled.number - 1)],
  ["products", "/products"],
  ["add-product", "/products/new"],
  ["product", "/products/" + products[0].id],
  ["inventory", "/inventory"],
  ["customers", "/customers"],
  ["customer", "/customers/" + customers[0].id],
  ["reviews", "/reviews"],
  ["review", "/reviews/" + reviews.at(-1).id],
  ["discounts", "/discounts"],
  ["payouts", "/payouts"],
  ["payout", "/payouts/" + buildPayouts(orders).at(-1).id],
  ["inbox", "/inbox"],
  ["conversation", "/inbox/t1"],
  ["apps", "/apps"],
  ["notifications", "/notifications"],
  ["help", "/help"],
  ["settings-store", "/settings"],
  ...["account", "appearance", "notifications", "team", "billing"].map((section) => ["settings-" + section, "/settings/" + section]),
  ["sign-in", "/sign-in"],
  ["sign-up", "/sign-up"],
  ["forgot-password", "/forgot-password"],
  ["reset-password", "/reset-password"],
  ["unknown-page", "/page-does-not-exist"],
  ...[401, 403, 404, 500, 503].flatMap((code) => [["error-" + code, "/" + code], ["shell-error-" + code, "/errors/" + code]]),
]

async function enterVerification(page) {
  await button(page, "Fill in").click()
  await button(page, "Sign in").click()
  await page.waitForURL((url) => url.pathname.endsWith("/verify"))
}

async function showAppearance(page) {
  const trigger = button(page, "Appearance settings")
  if (await trigger.isVisible()) await trigger.click()
  else {
    await page.locator("header").getByRole("button", { name: /^Account:/ }).click()
    await page.getByRole("menuitem", { name: "Appearance", exact: true }).click()
  }
  await page.locator('[data-slot="drawer-content"]').getByRole("heading", { name: "Appearance", exact: true }).waitFor()
}

async function openOrderAction(page, name) {
  const direct = button(page, name)
  if (await direct.isVisible()) await direct.click()
  else {
    await button(page, "More actions").click()
    await page.getByRole("menuitem", { name, exact: true }).click()
  }
  await page.getByRole(/Cancel/.test(name) ? "alertdialog" : "dialog").waitFor()
}

async function advanceOrder(page, step) {
  const next = button(page, "Continue")
  await page.getByRole("combobox", { name: "Customer", exact: true }).fill("Clara Moreau")
  await page.getByRole("option", { name: "Clara Moreau", exact: true }).click()
  await next.click()
  if (step === 2) return
  await button(page, "Add").click()
  await next.click()
  if (step === 3) return
  await page.getByText("Collected from the studio", { exact: true }).click()
  await next.click()
}

const states = [
  ["verify", "/sign-in", enterVerification],
  ["new-order-prints", "/orders/new", (page) => advanceOrder(page, 2)],
  ["new-order-shipping", "/orders/new", (page) => advanceOrder(page, 3)],
  ["new-order-review", "/orders/new", (page) => advanceOrder(page, 4)],
  ["order-fulfil-dialog", order, (page) => openOrderAction(page, "Fulfil order")],
  ["order-refund-dialog", order, (page) => openOrderAction(page, "Refund")],
  ["order-cancel-dialog", order, (page) => openOrderAction(page, "Cancel order")],
  ["command", "/", async (page) => {
    await page.keyboard.press("ControlOrMeta+k")
    await page.locator('[data-slot="command-input"]').waitFor()
  }],
  ["sidebar-collapsed", "/", async (page) => {
    await page.keyboard.press("ControlOrMeta+b")
  }],
  ["appearance", "/", showAppearance],
  ["customer-dialog", "/customers", async (page) => {
    await button(page, "Add customer").click()
    await page.getByRole("dialog").waitFor()
  }],
  ["stock-adjustment", "/inventory?product=p01", async (page) => {
    await page.getByRole("button", { name: /^Adjust stock,/ }).first().click()
    await page.getByRole("dialog", { name: "Adjust stock" }).waitFor()
  }],
  ["product-save-bar", "/products/" + products[0].id, async (page) => {
    const price = page.locator('[data-slot="number-input-control"][aria-label^="Price,"]').first()
    await price.fill("65")
    await price.press("Tab")
    await page.getByText("Unsaved changes", { exact: true }).waitFor()
  }],
  ["saved-replies", "/inbox/t1", async (page) => {
    await button(page, "Saved replies").click()
    await page.getByRole("menuitem", { name: "Frames", exact: true }).waitFor()
  }],
  ["team-role-menu", "/settings/team", async (page) => {
    await page.getByLabel("Role for Tomás Reilly", { exact: true }).click()
    await page.getByRole("option", { name: "Viewer", exact: true }).waitFor()
  }],
  ["app-connect", "/apps", async (page) => {
    await page.getByRole("list", { name: "Apps" }).getByRole("listitem").filter({ hasText: "PayPal" })
      .getByRole("button", { name: "Connect", exact: true }).click()
    await page.getByRole("dialog", { name: "Connect PayPal" }).waitFor()
  }],
  ["hide-review", "/reviews/" + reviews.at(-1).id, async (page) => {
    await button(page, "Hide from the shop").click()
    await button(page, "Publish review").waitFor()
  }],
  ["discount-drawer", "/discounts", async (page) => {
    await button(page, "Create discount").click()
    await page.getByRole("dialog").waitFor()
  }],
]

function normalizedSnapshot(snapshot) {
  const refs = new Map()
  return JSON.parse(JSON.stringify(snapshot, (key, value) => {
    if (key !== "ref" || typeof value !== "string") return value
    if (!refs.has(value)) refs.set(value, "ref" + (refs.size + 1))
    return refs.get(value)
  }))
}

async function capture(page, url, scene) {
  const [name, path, setup] = scene
  const errors = []
  const pageError = (error) => errors.push(error.message)
  const log = (message) => { if (message.type() === "error") errors.push(message.text()) }
  page.on("pageerror", pageError)
  page.on("console", log)
  try {
    const response = await page.goto(base(url) + (path === "/" ? "" : path), { waitUntil: "commit", timeout: 60000 })
    assert.ok(response?.ok(), "HTTP " + response?.status())
    await page.waitForFunction(() => window.__kfAgent && document.querySelector("[data-backroom]"), undefined, { timeout: 60000 })
    await setup?.(page)
    await page.evaluate(async () => {
      const images = [...document.images].filter((image) => {
        const rect = image.getBoundingClientRect()
        return rect.width && rect.height && rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth
      })
      await Promise.race([
        Promise.all([document.fonts.ready, ...images.map((image) => image.decode().catch(() => {}))]),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ])
    })
    const snapshot = await page.evaluate(() => window.__kfAgent.snapshot())
    return { png: (await page.screenshot({ animations: "disabled", timeout: 60000 })).toString("base64"), snapshot: normalizedSnapshot(snapshot), errors }
  } catch (error) {
    return { errors: [...errors, name + ": " + error.message] }
  } finally {
    page.off("pageerror", pageError)
    page.off("console", log)
  }
}

async function compare(canvas, react, svelte) {
  return canvas.evaluate(async ({ react, svelte }) => {
    const decode = (png) => {
      const image = new Image()
      image.src = "data:image/png;base64," + png
      return image.decode().then(() => image)
    }
    const [a, b] = await Promise.all([decode(react), decode(svelte)])
    const width = a.width
    const height = a.height
    const surface = document.createElement("canvas")
    surface.width = width * 2
    surface.height = height
    const ctx = surface.getContext("2d", { willReadFrequently: true })
    ctx.drawImage(a, 0, 0)
    ctx.drawImage(b, width, 0)
    const r = ctx.getImageData(0, 0, width, height).data
    const s = ctx.getImageData(width, 0, width, height).data
    let differing = 0
    for (let i = 0; i < r.length; i += 4) {
      if (Math.max(Math.abs(r[i] - s[i]), Math.abs(r[i + 1] - s[i + 1]), Math.abs(r[i + 2] - s[i + 2])) > 8) differing++
    }
    return { ratio: differing / (width * height), png: surface.toDataURL().split(",")[1] }
  }, { react, svelte })
}

await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: "chrome", headless: true })
const filter = process.env.KF_BACKROOM_SCENES ? new RegExp(process.env.KF_BACKROOM_SCENES) : /./
const profiles = process.env.KF_BACKROOM_PROFILES ? new RegExp(process.env.KF_BACKROOM_PROFILES) : /./
const results = []
try {
  const canvas = await browser.newPage()
  for (const width of [1440, 390]) {
    for (const theme of ["light", "dark"]) {
      if (!profiles.test(width + "-" + theme)) continue
      const options = {
        viewport: { width, height: width === 390 ? 780 : 900 },
        colorScheme: theme,
        isMobile: width === 390,
        hasTouch: width === 390,
      }
      const first = await browser.newPage(options)
      const second = await browser.newPage(options)
      for (const scene of [...selectedPages, ...states].filter(([name]) => filter.test(name))) {
        const id = [scene[0], width, theme].join("-")
        const [react, svelte] = await Promise.all([
          capture(first, reference, scene),
          capture(second, candidate, scene),
        ])
        let pixels = null
        let agents = false
        if (react.png && svelte.png) {
          const pair = await compare(canvas, react.png, svelte.png)
          pixels = pair.ratio
          await writeFile(join(output, id + ".png"), Buffer.from(pair.png, "base64"))
          agents = isDeepStrictEqual(react.snapshot, svelte.snapshot)
          if (!agents) {
            await writeFile(join(output, id + "-agents.json"), JSON.stringify({ react: react.snapshot, svelte: svelte.snapshot }, null, 2))
          }
        }
        results.push({ id, pixels, agents, errors: { react: react.errors, svelte: svelte.errors } })
        console.log(id, pixels === null ? "capture failed" : (pixels * 100).toFixed(3) + "%", agents ? "agent equal" : "agent differs")
        for (const error of [...react.errors, ...svelte.errors]) console.log("  " + error.split("\n")[0])
        await writeFile(join(output, "results.json"), JSON.stringify(results, null, 2) + "\n")
      }
      await first.close()
      await second.close()
    }
  }
} finally {
  await browser.close()
  await writeFile(join(output, "results.json"), JSON.stringify(results, null, 2) + "\n")
}
const failed = results.filter(({ pixels, agents, errors }) => pixels === null || pixels > threshold || !agents || errors.react.length || errors.svelte.length)
console.log(results.length - failed.length + "/" + results.length + " pairs within threshold with agent parity and no errors")
if (!results.length || failed.length) process.exitCode = 1
