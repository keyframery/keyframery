/* Run against the React lab by default. Set KF_EDITOR_TARGETS=vue or svelte to use a
   framework test app. KF_EDITOR_<RENDERER>_URL overrides the fixture URL.
   KF_EDITOR_CASES, KF_EDITOR_PROFILES, and KF_EDITOR_BROWSERS narrow the matrix.
   KF_EDITOR_COMPARE compares change transcripts and agent snapshots with a React JSON report.
   Set KF_EDITOR_MEASURE_LATENCY=1 only when explicitly measuring input.
   KF_EDITOR_INSTALL_URL runs the portable smoke against a clean registry install.
   Set KF_EDITOR_INSTALL_NAME to label that report and KF_EDITOR_SSR=1 to check server HTML. */
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { loadavg } from "node:os"
import path from "node:path"
import { chromium, firefox, webkit } from "playwright-core"

const slug = "rich-text-editor"
const fixtureName = "Reply to Morgan"
const output = process.env.KF_EDITOR_EVIDENCE ?? "/private/tmp/claude-501/kf-rte-v2-scratch/after"
const csv = value => value?.split(",").map(part => part.trim()).filter(Boolean)
const browserKinds = csv(process.env.KF_EDITOR_BROWSERS) ?? ["chromium"]
const chosen = csv(process.env.KF_EDITOR_TARGETS) ?? ["react"]
const only = new Set(csv(process.env.KF_EDITOR_CASES))
const install = process.env.KF_EDITOR_INSTALL_URL
const installName = process.env.KF_EDITOR_INSTALL_NAME ?? "installed"
const compare = process.env.KF_EDITOR_COMPARE
const skipLatency = process.env.KF_EDITOR_SKIP_LATENCY === "1" || process.env.KF_EDITOR_MEASURE_LATENCY !== "1"
const profiles = {
  desktop: { width: 1280, height: 900 },
  dark: { width: 1280, height: 900, dark: true },
  touch: { width: 390, height: 844, mobile: true },
  reduced: { width: 390, height: 844, mobile: true, dark: true, reduced: true },
  rtl: { width: 1280, height: 900, dir: "rtl" },
}
const compactCases = new Set([
  "BUBBLE", "SLASH", "BLOCK-MENU", "TABLE", "MENTION", "EMOJI", "LINK", "IMAGE-URL",
  "UPLOAD", "CODE-BLOCK", "FIND", "RESPONSIVE", "POPUP-MOTION", "ARIA", "CALLOUT", "COLOR", "HIGHLIGHT", "COMMENT-SEND",
  "KEYBOARD", "SAVE", "LARGE-DOCUMENT", "TABLE-OF-CONTENTS",
])
const rtlCases = new Set(["KEYBOARD", "NATIVE-INPUT", "LOCALE", "RESPONSIVE", "SLASH", "VALUE", "SAVE", "ARIA"])
const localTargets = {
  react: `http://localhost:${process.env.KF_LAB_PORT ?? 4811}/scripts/tests/fixtures/rich-text-editor-react.html`,
  vue: `http://localhost:${process.env.KF_VUE_TEST_PORT ?? 4818}/#/rich-text-editor-proof/usage`,
  svelte: `http://localhost:${process.env.KF_SVELTE_TEST_PORT ?? 4815}/#/rich-text-editor-proof`,
}
const timeout = Number(process.env.KF_EDITOR_TIMEOUT ?? 12_000)
const mod = process.platform === "darwin" ? "Meta" : "Control"
const browsers = { chromium, firefox, webkit }
const declaredCases = new Set()
const targets = Object.fromEntries(chosen.map(target =>
  [target, process.env[`KF_EDITOR_${target.toUpperCase()}_URL`] ?? localTargets[target]]))

// A 144×96 parcel label keeps image selection and the resize grips independently reachable.
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAJAAAABgCAIAAAB9tmz2AAAA7klEQVR42u3aIQ6AMAxA0Z0IAQJHuDkawy1whDOAwpGgSJu+5AtSuSfYlrVtXZSoZgmACZiAARMwASsBdh67fggYMAETMGBWE5iAAXsHG+epVMCAAQMGDBgwYMBs653DBAwYMGACBgwYMAEDBgyYgAFz+Rv5HhkYMGBJwWTTIWDABEzAgFlKYHJwzvYKERgwYP5hAgYMGDABAwYMmIABAwZMwIABA6a4YN3Q3z3f5t/nwIABA2YODBgwYObAgAEDZg4MGDBg5sCAAQMGBhgwYMXB5E2HgAETMAEDZimBCRgwBQwYMAETMGACJmDpuwBjjFd4xK8UkAAAAABJRU5ErkJggg==", "base64")
const clipboard = {
  google: '<b id="docs-internal-guid-x"><p dir="ltr" style="line-height:1.38"><span style="font-weight:700">Launch</span><span style="font-style:italic"> tomorrow</span></p><ul><li><p><span>Check routing</span></p></li></ul></b>',
  word: '<!--StartFragment--><p class="MsoNormal">Word <b>handoff</b></p><p class="MsoListParagraph" style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">1.<span>&nbsp; </span></span>Check Word</p><!--EndFragment-->',
  web: '<article><h2 onclick="void(0)">Service update</h2><p>Read the <a href="https://example.com/status">status page</a> and <a href="javascript:void(0)">details</a>.</p></article>',
}
const doc = (...text) => ({
  version: 1, type: "doc", blocks: (text.length ? text : [""]).map(line => ({
    type: "paragraph", content: line ? [{ type: "text", text: line }] : [],
  })),
})
const selector = part => `[data-slot="${slug}${part ? "-" + part : ""}"]`
const normalizeError = error => String(error?.message ?? error).split("\n").slice(0, 23).join("\n")
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())))
const structuralId = /^(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|rte-[a-z0-9]+-\d+)$/i

function transcript(changes) {
  const ids = new Map()
  function stableId(id) {
    if (!structuralId.test(id)) return id
    if (!ids.has(id)) ids.set(id, `structural-${ids.size + 1}`)
    return ids.get(id)
  }
  return changes.map(({ value, ...event }) => {
    const serialized = typeof value === "string"
      ? value.replace(/(data-rte-id=")([^"]+)"/g, (_match, attr, id) => `${attr}${stableId(id)}"`)
      : JSON.stringify(value, (key, entry) => key === "id" && typeof entry === "string" ? stableId(entry) : entry)
    return { ...event, valueHash: createHash("sha256").update(serialized).digest("hex").slice(0, 16) }
  })
}

async function headingIcons(menu) {
  for (const level of [1, 2, 3]) {
    const row = menu.getByRole("option", { name: `Heading ${level}`, exact: true })
    assert.equal(await row.locator("kbd").textContent(), "#".repeat(level))
    const icon = row.locator("svg").first()
    assert.equal(await icon.getAttribute("width"), "16")
    assert.equal(await icon.getAttribute("height"), "16")
    assert.equal(await icon.getAttribute("stroke-width"), "1.5")
    assert.equal(await icon.getAttribute("aria-hidden"), "true")
  }
}
const latencySummary = raw => {
  const sorted = [...raw].sort((a, b) => a - b)
  const percentile = fraction => sorted[Math.ceil(fraction * sorted.length) - 1]
  return { raw, p50: percentile(0.5), p95: percentile(0.95), max: sorted.at(-1) }
}

async function suite(browser, kind, target, profile, selected) {
  const { width, height, mobile = false, dark = false, reduced = false, dir = "ltr" } = profiles[profile]
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: mobile,
    colorScheme: dark ? "dark" : "light",
    reducedMotion: reduced ? "reduce" : "no-preference",
  })
  await ctx.route("https://example.com/rich-text-editor-test.png", route => route.fulfill({ body: png, contentType: "image/png" }))
  await ctx.route("https://example.com/tracking*", route => route.fulfill({ body: "Local link proof", contentType: "text/plain" }))
  await ctx.addInitScript(({ dark, dir }) => {
    document.addEventListener("DOMContentLoaded", () => {
      if (dark) document.documentElement.classList.add("dark")
      document.documentElement.dir = dir
    }, { once: true })
  }, { dark, dir })
  const page = await ctx.newPage()
  page.setDefaultTimeout(timeout)
  const errors = []
  let currentCase = "BOOT"
  let navigation = 0
  let configureCount = 0
  let recordedChanges = []
  const scripts = new Set()
  page.on("response", response => {
    if (response.request().resourceType() === "script") scripts.add(new URL(response.url()).pathname)
  })
  page.on("framenavigated", frame => {
    if (frame === page.mainFrame()) navigation += 1
  })
  const observeErrors = page => {
    page.on("pageerror", error => {
      errors.push({ case: currentCase, message: error.message, stack: error.stack?.split("\n").slice(0, 8).join("\n") })
      console.error(`${kind}/${target}/${profile} PAGE ERROR in ${currentCase}: ${error.message}`)
    })
    page.on("console", message => {
      const text = message.text()
      if (["error", "warning"].includes(message.type()) &&
        !/favicon\.ico/.test(message.location().url) &&
        !/Download (the )?(React|Vue) DevTools/.test(text)) errors.push({ case: currentCase, message: text, location: message.location() })
    })
  }
  observeErrors(page)
  const results = []
  const root = page.locator(install ? selector("") : `[data-rich-text-proof] ${selector("")}`).first()
  const editable = root.locator(selector("editable"))
  const document = root.locator(selector("document"))
  const toolbar = root.locator(selector("toolbar"))
  const staticTool = name => toolbar.getByRole("button", { name, exact: true }).filter({ visible: true })
  const activeMenu = () => page.getByRole("menu").filter({ visible: true })
  const click = locator => mobile ? locator.tap() : locator.click()
  const shot = async (name, capturedPage = page) => {
    if (process.env.KF_EDITOR_SCREENSHOTS === "0") return
    const theme = dark ? "dark" : "light"
    const suffix = dir === "rtl" ? "-rtl" : reduced ? "-reduced" : ""
    const file = path.join(output, `${kind}-${target}-${width}-${theme}${suffix}-${name}.png`)
    await capturedPage.screenshot({ path: file, timeout, animations: "disabled" })
    return file
  }
  const pressed = name => staticTool(name).getAttribute("aria-pressed")
  const press = async key => { await page.keyboard.press(key); await frame(page) }
  const type = async text => { await page.keyboard.insertText(text); await frame(page) }
  const keys = async text => { await page.keyboard.type(text); await frame(page) }
  const text = () => editable.textContent()
  const html = () => editable.innerHTML()
  const changes = () => page.evaluate(() => window.kfRichTextProof.changes)
  const recordChanges = async () => {
    if (configureCount) recordedChanges.push(transcript(await changes()))
  }
  const reasons = async () => (await changes()).map(({ reason, source, canceled }) => ({ reason, source, canceled }))
  const last = async (reason, source) => {
    const value = (await changes()).at(-1)
    assert.equal(value?.reason, reason)
    if (source) assert.equal(value.source, source)
    assert.equal(value.canceled, false)
    return value
  }
  const example = async (name, run) => {
    const examplePage = await ctx.newPage()
    observeErrors(examplePage)
    examplePage.setDefaultTimeout(timeout)
    const route = new URL(targets[target])
    route.searchParams.set("example", name)
    try {
      await examplePage.goto(route.href, { waitUntil: "domcontentloaded", timeout: 60000 })
      return await run(examplePage)
    } finally {
      await examplePage.close()
    }
  }
  const ensureRole = async (locator, role, label) => {
    const shape = await locator.evaluate(el => ({
      role: el.getAttribute("role"),
      label: el.getAttribute("aria-label") ?? el.ownerDocument.getElementById(el.getAttribute("aria-labelledby"))?.textContent?.trim(),
    }))
    assert.equal(shape.role, role)
    assert.equal(shape.label, label)
  }
  const ready = () => page.waitForFunction(() => typeof window.kfRichTextProof?.configure === "function", null, { timeout: 30_000 })
  const configure = async (options = {}) => {
    await ready()
    await recordChanges()
    configureCount++
    const epoch = await page.evaluate(options => {
      window.kfRichTextProof.configure(options)
      return window.kfRichTextProof.state().epoch
    }, { layout: "document", dir, ...options })
    await page.locator(`[data-proof-epoch="${epoch}"]`).waitFor({ state: "attached" })
    await (options.readOnly || options.disabled ? document : editable).waitFor({ state: "visible" })
    await frame(page)
  }
  const select = async (from, to = from, within = "") => {
    await editable.evaluate((el, { from, to, within }) => {
      const scope = within ? el.querySelector(within) : el
      if (!scope) throw new Error(`Selection scope is absent: ${within}`)
      el.focus()
      const walker = el.ownerDocument.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
      const nodes = []
      while (walker.nextNode()) nodes.push(walker.currentNode)
      function endpoint(offset) {
        if (!nodes.length && offset === 0) return [scope.firstElementChild ?? scope, 0]
        for (const node of nodes) {
          if (offset <= node.length) return [node, offset]
          offset -= node.length
        }
        throw new Error(`Selection ended beyond text, ${offset} characters remain`)
      }
      el.ownerDocument.getSelection().setBaseAndExtent(...endpoint(from), ...endpoint(to))
    }, { from, to, within })
    await frame(page)
  }
  const openTool = async name => {
    const button = staticTool(name).or(root.getByRole("button", { name, exact: true })).filter({ visible: true }).first()
    if (await button.isVisible()) await click(button)
    else {
      await click(staticTool("More"))
      await click(activeMenu().getByRole("menuitem", { name, exact: true }))
    }
  }
  const command = async (name, panel = "More") => {
    const button = staticTool(name)
    if (await button.isVisible()) await click(button)
    else {
      await openTool(panel)
      await click(activeMenu().getByRole("menuitem", { name, exact: true }))
    }
    await frame(page)
  }
  const insertTable = async (rows = 3, columns = 3) => {
    await command("Table", "Insert")
    const picker = root.locator(selector("table-picker"))
    await picker.waitFor()
    await shot("table-size")
    await click(picker.locator(`[data-table-rows="${rows}"][data-table-cols="${columns}"]`))
    await editable.locator("table").waitFor()
  }
  const paste = async (markup, plain, files = [], drop = false) => {
    await editable.evaluate((el, { markup, plain, files, drop }) => {
      const data = new DataTransfer()
      if (typeof markup === "string") data.setData("text/html", markup)
      if (typeof plain === "string") data.setData("text/plain", plain)
      for (const file of files) data.items.add(new File([new Uint8Array(file.data)], file.name, { type: "image/png" }))
      const options = { bubbles: true, cancelable: true }
      const { left, top } = el.getBoundingClientRect()
      const event = drop
        ? new DragEvent("drop", { ...options, dataTransfer: data, clientX: left + 24, clientY: top + 30 })
        : new ClipboardEvent("paste", { ...options, clipboardData: data })
      // Preserve the same fixture payload when a browser drops synthetic clipboard data.
      if (!drop && event.clipboardData !== data) Object.defineProperty(event, "clipboardData", { value: data })
      el.dispatchEvent(event)
    }, { markup, plain, files, drop })
    await frame(page)
  }
  const pattern = async (part, name, all = false) => {
    const locator = part === "image-dialog" ? root.getByRole("dialog").filter({ has: page.locator(selector(part)) })
      : part === "clear-dialog" ? root.getByRole("alertdialog").filter({ has: page.locator(selector(part)) })
        : root.locator(selector(part))
    const findings = []
    for (const el of all ? await locator.all() : [locator.first()]) {
      await el.waitFor()
      const outcome = await el.evaluate(async (el, name) => {
        try { await window.kfRichTextProof.checkPattern(el, name); return null }
        catch (error) { return error.message }
      }, name)
      if (outcome) findings.push(outcome)
    }
    if (findings.length) throw new Error(findings.join("\n"))
  }
  const check = async (id, name, run) => {
    declaredCases.add(id)
    if ((selected.size && !selected.has(id)) || (skipLatency && id === "LATENCY")) return
    currentCase = id
    const beforeNavigation = navigation
    configureCount = 0
    recordedChanges = []
    let reloaded = false
    try {
      if (!mobile && !install) await page.mouse.move(0, 0)
      let details
      try {
        details = await run()
      } catch (error) {
        // Vite may reload once after resolving the lazy Markdown codec for the first time.
        if (install || navigation === beforeNavigation) throw error
        reloaded = true
        configureCount = 0
        recordedChanges = []
        await ready()
        details = await run()
      }
      await recordChanges()
      results.push({ id, name, status: "PASS", details, transcript: recordedChanges, ...(reloaded ? { reloaded: true } : {}) })
    } catch (error) {
      results.push({
        id, name, status: "FAIL", error: normalizeError(error),
        html: await editable.first().innerHTML({ timeout: 500 }).then(value => value.slice(0, 6000)).catch(() => undefined),
        changes: await reasons().catch(() => []),
      })
    }
    const result = results.at(-1)
    console.log(`${kind}/${target}/${profile} ${result.status} ${id} ${name}${result.error ? "\n" + result.error : ""}`)
  }
  async function installedCase(id, name, run) {
    await check(id, name, async () => {
      scripts.clear()
      const response = await page.goto(install, { waitUntil: "load", timeout: 60000 })
      assert(response?.ok(), "Installed app serves a successful document response")
      if (process.env.KF_EDITOR_SSR === "1") {
        const serverHTML = await response.text()
        assert.match(serverHTML, /<[a-z]+\b[^>]*data-slot="rich-text-editor"/i, "Editor root is in the server HTML")
        assert.match(serverHTML, /<[a-z]+\b[^>]*data-slot="rich-text-editor-viewport"/i, "Editor viewport is in the server HTML")
      }
      await editable.waitFor()
      const initialScripts = [...scripts].sort()
      await editable.focus()
      await press(`${mod}+a`)
      await press("Backspace")
      await run()
      return { initialScripts, interactionScripts: [...scripts].filter(src => !initialScripts.includes(src)).sort() }
    })
  }
  try {
    if (install) {
      const slash = root.locator(selector("slash-menu"))
      await installedCase("INSTALL", "Type, format and undo in the installed editor", async () => {
        await type("Installed reply")
        await press(`${mod}+a`)
        await press(`${mod}+b`)
        assert.equal(await editable.locator("strong").textContent(), "Installed reply")
        await press(`${mod}+z`)
        assert.equal(await editable.locator("strong").count(), 0)
      })
      await installedCase("INSTALL-SLASH", "Open slash suggestions and insert a heading", async () => {
        await keys("/")
        await headingIcons(slash)
        await press("ArrowDown")
        await press("Enter")
        await type("Delivery window")
        assert.equal(await editable.locator("h2").textContent(), "Delivery window")
      })
      await installedCase("INSTALL-FIND", "Load Find and highlight matching text", async () => {
        await type("The revised collection window is Tuesday.")
        await press(`${mod}+f`)
        await root.locator(selector("find-bar")).getByRole("textbox", { name: "Find", exact: true }).fill("collection")
        const match = editable.locator("[data-rte-find-current]")
        assert.equal(await match.textContent(), "collection")
        await press("Escape")
        await root.locator(selector("find-bar")).waitFor({ state: "detached" })
      })
      await installedCase("INSTALL-TABLE", "Load table editing from the size picker", async () => {
        await keys("/table")
        await slash.getByRole("option", { name: "Table", exact: true }).waitFor()
        await press("Enter")
        const picker = root.locator(selector("table-picker"))
        await click(picker.locator('[data-table-rows="2"][data-table-cols="2"]'))
        const table = editable.getByRole("table")
        await table.waitFor()
        assert.equal(await table.getByRole("row").count(), 2)
        await click(table.locator("td").first())
        await press("Tab")
        await type("North quay")
        assert.equal(await table.locator("td").last().textContent(), "North quay")
      })
      await installedCase("INSTALL-IMAGE", "Insert an image and load its resize handles", async () => {
        await keys("/image")
        await slash.getByRole("option", { name: "Image", exact: true }).waitFor()
        await press("Enter")
        const dialog = root.locator(selector("image-dialog"))
        await dialog.getByLabel("Image URL").fill("https://example.com/rich-text-editor-test.png")
        await dialog.getByLabel("Alt text").fill("Delivery label")
        await click(dialog.getByRole("button", { name: "Insert image" }))
        await click(editable.getByRole("img", { name: "Delivery label" }))
        await editable.locator('[data-resize-handle="bottom-right"]').waitFor({ state: "attached" })
      })
      await installedCase("INSTALL-MARKDOWN", "Load the Markdown codec on paste", async () => {
        await paste(null, "## Delivery window\n\n**Ready** today.")
        assert.equal(await editable.locator("h2").textContent(), "Delivery window")
        assert.equal(await editable.locator("strong").textContent(), "Ready")
      })
      return { target, profile, results, errors }
    }
    await page.goto(targets[target], { waitUntil: "commit", timeout: 60000 })
    await ready()
    await root.waitFor()

    await check("BOLD", "Mixed bold state, pointer toggle and keyboard removal", async () => {
      await configure({ format: "html", value: "<p><strong>Launch</strong> <em>window</em></p>" })
      await select(0, 13)
      assert.equal(await pressed("Bold"), "mixed")
      await click(staticTool("Bold"))
      assert.equal((await editable.locator("strong").allTextContents()).join(""), "Launch window")
      await select(0, 13)
      await press(`${mod}+b`)
      assert.equal(await editable.locator("strong").count(), 0)
      await last("format", "keyboard")
      assert.equal(await editable.locator("em").textContent(), "window")
      return { changes: await reasons() }
    })

    const marks = [
      ["ITALIC", "Italic", "em", `${mod}+i`],
      ["UNDERLINE", "Underline", "u", `${mod}+u`],
      ["STRIKE", "Strikethrough", "s, del", `${mod}+Shift+x`],
      ["INLINE-CODE", "Inline code", "code", `${mod}+e`],
      ["SUBSCRIPT", "Subscript", "sub"],
      ["SUPERSCRIPT", "Superscript", "sup"],
    ]
    for (const [id, label, tag, shortcut] of marks) {
      await check(id, `${label} applies to the selection and undoes cleanly`, async () => {
        await configure({ value: doc("Release window") })
        await select(0, 7)
        if (shortcut) await press(shortcut)
        else await command(label)
        assert.equal(await editable.locator(tag).textContent(), "Release")
        await press(`${mod}+z`)
        assert.equal(await editable.locator(tag).count(), 0)
        assert.equal(await text(), "Release window")
        return { changes: await reasons() }
      })
    }

    await check("HEADINGS", "Paragraph, three heading levels and hard line break", async () => {
      await configure({ value: doc("Launch window") })
      await select(0)
      for (let level = 1; level <= 3; level++) {
        await command(`Heading ${level}`, "Turn into")
        if (await staticTool("Turn into").isVisible()) assert.equal(await staticTool("Turn into").innerText(), `Heading ${level}`)
        assert.equal(await editable.locator(`h${level}`).textContent(), "Launch window")
      }
      await command("Text", "Turn into")
      await activeMenu().waitFor({ state: "hidden" })
      assert.equal(await editable.locator("p").textContent(), "Launch window")
      await select(6, 6, "p")
      await editable.press("Shift+Enter")
      await editable.locator("p > br:not(.ProseMirror-trailingBreak)").waitFor({ state: "attached" })
      return { changes: await reasons() }
    })

    await check("NUMBERED-LIST", "Ordered list start number and keyboard nesting", async () => {
      await configure({ format: "html", value: '<ol start="4"><li><p>Prepare</p></li><li><p>Publish</p></li></ol>' })
      await select(1, 1, "li:nth-child(2) > p")
      await press("Tab")
      assert.equal(await editable.locator("ol ol li").textContent(), "Publish")
      await press("Shift+Tab")
      assert.equal(await editable.locator("ol > li").count(), 2)
      assert.equal(await editable.locator("ol").getAttribute("start"), "4")
      await press("Escape")
      await press("Tab")
      assert.equal(await editable.evaluate(el => el.contains(el.ownerDocument.activeElement)), false)
      assert.equal(await editable.locator("ol > li").count(), 2)
      return { changes: await reasons() }
    })

    await check("BULLETED-LIST", "Bulleted list conversion and nested keyboard editing", async () => {
      await configure({ value: doc("Prepare", "Publish") })
      await select(0, 14)
      await command("Bulleted list")
      assert.equal(await editable.locator("ul > li").count(), 2)
      await select(1, 1, "li:nth-child(2) > p")
      await press("Tab")
      assert.equal(await editable.locator("ul ul li").textContent(), "Publish")
      await press("Shift+Tab")
      assert.equal(await editable.locator("ul > li").count(), 2)
    })

    await check("TASK-LIST", "Task list uses an accessible checkbox and task state is undoable", async () => {
      await configure({ value: doc("Verify changes") })
      await select(0)
      await command("Task list")
      const checkbox = editable.getByRole("checkbox", { name: "Verify changes" })
      await click(checkbox)
      await frame(page)
      assert.equal(await checkbox.getAttribute("aria-checked"), "true", JSON.stringify({
        checkbox: await checkbox.evaluate(element => element.outerHTML),
        acceptedChanges: await changes(),
      }))
      await press(`${mod}+z`)
      assert.equal(await checkbox.getAttribute("aria-checked"), "false")
      assert.equal(await editable.locator('input[type="checkbox"]').count(), 0)
    })

    await check("QUOTE", "Convert a paragraph to a quote and restore it", async () => {
      await configure({ value: doc("Verify changes") })
      await select(0)
      await command("Quote", "Turn into")
      assert.match(await html(), /<blockquote>/i)
      await press(`${mod}+z`)
      assert.equal(await editable.locator("blockquote").count(), 0)
    })

    await check("CODE-BLOCK", "Syntax, language picker, literal input and copy", async () => {
      await configure({ format: "html", value: "<p>const ready = true</p>" })
      await select(0)
      await command("Code block", "Insert")
      const code = editable.locator("pre")
      if (!mobile) await code.hover()
      const controls = root.locator(selector("code-toolbar"))
      if (mobile) {
        await controls.waitFor()
        const block = await code.boundingBox(), tools = await controls.boundingBox()
        assert(tools.y + tools.height <= block.y + 1, "Code keys clear the first line")
      }
      await click(controls.getByRole("combobox", { name: "Code language" }).or(controls.getByRole("button", { name: "Code language" })))
      await click(page.getByRole("option", { name: "JavaScript", exact: true }))
      assert.match(await html(), /language-javascript|data-rte-language="javascript"/)
      await select(18, 18, "pre")
      await page.keyboard.press("End")
      await keys(" **literal**")
      assert.match(await code.textContent(), /\*\*literal\*\*/)
      await code.locator("[data-rte-code-token]").first().waitFor()
      if (kind === "chromium") {
        await ctx.grantPermissions(["clipboard-read", "clipboard-write"])
        await click(controls.getByRole("button", { name: /copy code/i }))
        await page.waitForFunction(async () => (await navigator.clipboard.readText()).includes("const ready"))
      }
      return { screenshot: await shot("code-block") }
    })

    await check("DIVIDER", "Insert a semantic divider and undo", async () => {
      await configure()
      await editable.focus()
      await command("Divider", "Insert")
      assert.equal(await editable.locator("hr").count(), 1)
      await press(`${mod}+z`)
      assert.equal(await editable.locator("hr").count(), 0)
      return { changes: await reasons() }
    })

    await check("LINK", "Link popover edits safe links and rejects disallowed URLs", async () => {
      await configure({ value: doc("Track the shipment") })
      await select(0, 18)
      await press(`${mod}+k`)
      const popover = root.locator(selector("link-popover"))
      await popover.getByLabel("Link address").fill("javascript:void(0)")
      await click(popover.getByRole("button", { name: "Save link" }))
      assert.equal(await editable.locator("a").count(), 0)
      await popover.getByLabel("Link address").fill("https://example.com/tracking")
      await click(popover.getByRole("button", { name: "Save link" }))
      assert.equal(await editable.locator('a[href="https://example.com/tracking"]').textContent(), "Track the shipment")
      await last("insert-link")
      await select(2)
      await press(`${mod}+k`)
      assert.equal(await popover.getByLabel("Link address").inputValue(), "https://example.com/tracking")
      const revised = "https://example.com/tracking?parcel=32"
      await popover.getByLabel("Link address").fill(revised)
      await click(popover.getByRole("button", { name: "Save link" }))
      assert.equal(await editable.getByRole("link", { name: "Track the shipment" }).getAttribute("href"), revised)
      await select(2)
      await press(`${mod}+k`)
      const screenshot = await shot("link-popover")
      const open = popover.getByRole("link", { name: /open/i }).or(popover.getByRole("button", { name: /open/i }))
      const opened = ctx.waitForEvent("page", { timeout })
      await click(open)
      const destination = await opened
      await destination.waitForURL(revised)
      await destination.close()
      if (kind === "chromium") {
        await ctx.grantPermissions(["clipboard-read", "clipboard-write"])
        await click(popover.getByRole("button", { name: /copy link/i }))
        await page.waitForFunction(async href => (await navigator.clipboard.readText()) === href, revised)
      }
      await click(popover.getByRole("button", { name: "Remove link" }))
      assert.equal(await editable.locator("a").count(), 0)
      return { screenshot, changes: await reasons() }
    })

    await check("AUTOLINK", "Typed URL turns into a link after a word boundary", async () => {
      await configure()
      await editable.focus()
      await keys("See https://example.com/notes ")
      assert.equal(await editable.getByRole("link", { name: "https://example.com/notes" }).getAttribute("href"), "https://example.com/notes")
    })

    await check("PASTE-LINK", "Paste URL over a selection without changing its text", async () => {
      await configure({ value: doc("Read the notes") })
      await select(9, 14)
      await paste(null, "https://example.com/notes")
      const link = editable.getByRole("link", { name: "notes", exact: true })
      assert.equal(await link.getAttribute("href"), "https://example.com/notes")
      assert.equal(await text(), "Read the notes")
    })

    for (const [id, panel, label, markSelector] of [
      ["COLOR", "Text colour", /red/i, '[style*="color"]'],
      ["HIGHLIGHT", "Text colour", /yellow/i, "mark"],
    ]) {
      await check(id, `${panel} palette applies only to the selection`, async () => {
        await configure({ value: doc("Release window") })
        await select(0, 7)
        await openTool(panel)
        const menu = activeMenu()
        const swatch = menu.getByRole("menuitem", { name: label })
        await swatch.waitFor()
        const screenshot = await shot(id.toLowerCase() + "-palette")
        await click(swatch)
        assert.equal(await editable.locator(markSelector).textContent(), "Release")
        await command("Clear formatting")
        assert.equal(await editable.locator(markSelector).count(), 0)
        assert.equal(await text(), "Release window")
        return { screenshot }
      })
    }

    await check("ALIGN", "Alignment and text direction apply to the current block", async () => {
      await configure({ value: doc("Track the shipment") })
      await select(0)
      await command("Align center", "Alignment")
      await command("Right to left")
      assert.equal(await editable.locator("p").evaluate(el => getComputedStyle(el).textAlign), "center")
      assert.equal(await editable.locator("p").evaluate(el => getComputedStyle(el).direction), "rtl")
      assert.equal(await text(), "Track the shipment")
      return { changes: await reasons() }
    })

    await check("IMAGE-URL", "Image URL policy, editable alt text and alignment", async () => {
      await configure()
      await editable.focus()
      await command("Image", "Insert")
      const dialog = root.locator(selector("image-dialog"))
      await dialog.getByLabel("Image URL").fill("data:image/png;base64,cG5n")
      await dialog.getByLabel("Alt text").fill("Updated delivery label")
      await click(dialog.getByRole("button", { name: "Insert image" }))
      assert.equal(await editable.locator("img").count(), 0)
      await dialog.getByLabel("Image URL").fill("https://example.com/rich-text-editor-test.png")
      await click(dialog.getByRole("button", { name: "Insert image" }))
      const image = editable.getByRole("img", { name: "Updated delivery label" })
      await image.waitFor()
      await last("insert-image")

      await click(image)
      const toolbar = root.locator(selector("image-toolbar"))
      await toolbar.waitFor()
      await shot("image-controls")
      await click(toolbar.getByRole("button", { name: /edit image/i }))
      await shot("image-dialog")
      await dialog.getByLabel("Alt text").fill("Barcode for parcel 32")
      await click(dialog.getByRole("combobox", { name: "Alignment" }))
      await click(page.getByRole("option", { name: "Center", exact: true }))
      await click(dialog.getByRole("button", { name: "Save image" }))
      const updated = editable.getByRole("img", { name: "Barcode for parcel 32" })
      await updated.waitFor()
      assert.equal(await updated.getAttribute("data-rte-align"), "center")
      return { changes: await reasons() }
    })

    await check("IMAGE-RESIZE", "Drag a resize handle and persist the resulting dimensions", async () => {
      await configure({ format: "html", value: '<img src="https://example.com/rich-text-editor-test.png" alt="Parcel" width="128" height="128">' })
      const image = editable.getByRole("img", { name: "Parcel" })
      await click(image)
      const before = (await image.boundingBox()).width
      const handle = editable.locator('[data-resize-handle="bottom-right"]')
      const box = await handle.boundingBox()
      assert(box, "Image resize handle is mounted")
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 44, y + 44, { steps: 8 })
      await page.mouse.up()
      await frame(page)
      assert.notEqual((await image.boundingBox()).width, before)
      const value = (await changes()).at(-1).value
      assert.match(value, /(?:width=["']\d+|width:\s*\d+px)/i)
    })

    await check("UPLOAD", "Host upload exposes progress, retries and omits provisional data", async () => {
      await configure()
      await editable.focus()
      await page.evaluate(() => window.kfRichTextProof.failNextUpload())
      await command("Image", "Insert")
      const dialog = root.locator(selector("image-dialog"))
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        click(dialog.getByRole("button", { name: "Choose file", exact: true })),
      ])
      await chooser.setFiles({ name: "slow-label.png", mimeType: "image/png", buffer: png })
      await dialog.getByLabel("Alt text").fill("Shipping label")
      await click(dialog.getByRole("button", { name: "Insert image" }))
      const uploads = root.locator(selector("upload-status"))
      const progress = uploads.getByRole("progressbar", { name: "Image upload progress" })
      await progress.and(page.locator('[aria-valuenow="25"]')).waitFor()
      await shot("upload-progress")
      await uploads.getByRole("button", { name: "Retry", exact: true }).waitFor()
      assert.deepEqual(await changes(), [], "Failed provisional upload stays out of the serialized draft")
      const failure = await shot("upload-failed")
      await click(uploads.getByRole("button", { name: "Retry", exact: true }))
      await editable.getByRole("img", { name: "Shipping label" }).waitFor()
      await last("upload-complete")
      return { failure, uploads: await page.evaluate(() => window.kfRichTextProof.uploads), changes: await reasons() }
    })

    await check("IMAGE-PASTE-DROP", "Clipboard and drop upload require alt and support removal", async () => {
      await configure()
      await editable.focus()
      const uploads = root.locator(selector("upload-status"))
      const file = { name: "slow.png", data: [...png] }
      await paste(null, "Copied text", [file])
      await uploads.getByLabel("Alt text").fill("Pasted label")
      await click(uploads.getByRole("button", { name: /Insert image|Upload image/ }))
      await editable.getByRole("img", { name: "Pasted label" }).waitFor()
      assert.match(await text(), /Copied text/)
      await paste(null, null, [{ ...file, name: "dropped.png" }], true)
      await click(uploads.getByRole("button", { name: "Remove upload", exact: true }))
      assert.equal(await editable.locator("img").count(), 1)
      return { uploads: await page.evaluate(() => window.kfRichTextProof.uploads), changes: await reasons() }
    })

    await check("IMAGE-QUEUE", "Concurrent drops retain source order when the second upload finishes first", async () => {
      await configure()
      await editable.focus()
      await paste(null, null, ["slow-first.png", "second.png"].map(name => ({ name, data: [...png] })), true)
      const uploads = root.locator(selector("upload-status"))
      for (const [file, alt] of [["slow-first.png", "First parcel"], ["second.png", "Second parcel"]]) {
        const upload = uploads.locator("[data-upload-id]").filter({ hasText: file })
        await upload.getByRole("textbox", { name: "Alt text" }).fill(alt)
        await click(upload.getByRole("button", { name: "Upload image" }))
      }
      await editable.getByRole("img", { name: "Second parcel", exact: true }).waitFor()
      await editable.getByRole("img", { name: "First parcel", exact: true }).waitFor()
      assert.deepEqual(await editable.locator("img").evaluateAll(images => images.map(image => image.alt)), ["First parcel", "Second parcel"])
      const completed = (await changes()).filter(change => change.reason === "upload-complete")
      assert.equal(completed.length, 2)
      assert.match(JSON.stringify(completed[0].value), /Second parcel/)
      assert.doesNotMatch(JSON.stringify(completed[0].value), /First parcel/)
    })

    await check("TABLE", "Size picker, semantic headers, cell navigation, row and column commands", async () => {
      await configure({ layout: "document" })
      await editable.focus()
      await insertTable()
      const table = editable.locator("table")
      assert.equal(await table.locator("tr").count(), 3)
      assert.equal(await table.locator("th").count(), 3)
      assert.equal(await table.locator('th[scope="col"]').count(), 3)
      await click(table.locator("th p").first())
      await type("Release")
      await press("Tab")
      await type("Owner")
      assert.match(await table.locator("th").nth(1).textContent(), /Owner/)
      await click(table.locator("th p").nth(1))
      await openTool("Table tools")
      const cellMenu = root.locator(selector("table-menu"))
      await cellMenu.waitFor()
      const menuScreenshot = await shot("table-menu")
      await click(cellMenu.getByRole("menuitem", { name: "Insert row below", exact: true }))
      await frame(page)
      assert.equal(await table.locator("tr").count(), 4)
      await click(table.locator("th p").nth(1))
      await command("Insert column after", "Table tools")
      assert.equal(await table.locator("tr").first().locator("th,td").count(), 4)
      assert.equal(await table.locator("th").nth(1).textContent(), "Owner")
      assert.equal(await table.locator("th").nth(2).textContent(), "")
      await click(table.locator("th p").nth(1))
      await command("Toggle header row", "Table tools")
      assert.equal(await table.locator("th").count(), 0)
      const header = table.locator("tr").first()
      await click(header.locator("td p").nth(2))
      await command("Delete column", "Table tools")
      assert.equal(await header.locator("td").count(), 3)
      assert.equal(await header.locator("td").nth(1).textContent(), "Owner")
      await click(table.locator("tr").nth(1).locator("td p").first())
      await command("Delete row", "Table tools")
      assert.equal(await table.locator("tr").count(), 3)
      assert.deepEqual(await header.locator("td").allTextContents(), ["Release", "Owner", ""])
      await click(table.locator("td p").last())
      await press("Tab")
      assert.equal(await table.locator("tr").count(), 3, "Tab from the last cell leaves without appending a row")
      assert.equal(await editable.evaluate(el => el.contains(el.ownerDocument.activeElement)), false)
      await click(table.locator("td p").first())
      await command("Delete table", "Table tools")
      assert.equal(await table.count(), 0)
      await last("table-command")
      await press(`${mod}+z`)
      assert.equal(await table.count(), 1)
      await last("undo", "keyboard")
      assert.equal(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true)
      return { shot: await shot("table"), menuScreenshot, changes: await reasons() }
    })

    await check("TABLE-MERGE-SPLIT", "Merge adjacent cells and split them again", async () => {
      await configure({ layout: "document" })
      await editable.focus()
      await insertTable(2, 2)
      const table = editable.locator("table")
      const cells = table.locator("td p")
      await cells.first().click()
      await cells.nth(1).click({ modifiers: ["Shift"] })
      await frame(page)
      assert.equal(await table.locator(".selectedCell").count(), 2)
      await command("Merge cells", "Table tools")
      assert.equal(await table.locator("tr").last().locator("td").count(), 1)
      assert.equal(await table.locator("td").last().getAttribute("colspan"), "2")
      await command("Split cell", "Table tools")
      assert.equal(await table.locator("tr").last().locator("td").count(), 2)
    })

    await check("TABLE-RESIZE", "Drag a column edge and persist column width", async () => {
      await configure({ layout: "document" })
      await editable.focus()
      await insertTable(2, 2)
      const cell = editable.locator("th").first()
      const box = await cell.boundingBox()
      await cell.hover({ position: { x: box.width - 2, y: box.height / 2 } })
      const grip = cell.locator(".column-resize-handle")
      await grip.waitFor()
      await shot("table-resize")
      const handle = await grip.boundingBox()
      const x = handle.x + handle.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 45, y, { steps: 8 })
      await page.mouse.up()
      await frame(page)
      const width = await cell.getAttribute("colwidth") ?? await cell.getAttribute("data-colwidth")
      const persisted = (await changes()).at(-1).value.blocks?.find(block => block.type === "table")?.rows[0].cells[0].colwidth
      assert(Number(width?.split(",")[0]) > 0 || persisted?.[0] > 0, "Column width is saved")
    })

    await check("BUBBLE", "Selection toolbar applies formatting and supports keyboard entry", async () => {
      await configure({ value: doc("Delivery update") })
      await select(0, 8)
      const floating = root.locator(selector("floating-toolbar"))
      await floating.waitFor()
      const captured = await shot("selection")
      await press("Alt+F10")
      assert.equal(await floating.evaluate(el => el.contains(el.ownerDocument.activeElement)), true)
      await click(floating.getByRole("button", { name: "Bold", exact: true }))
      assert.equal(await editable.locator("strong").textContent(), "Delivery")
      const changesAfterFormatting = await reasons()
      await configure({ toolbar: false, value: doc("Delivery update", ...Array.from({ length: 28 }, (_, i) => `Dispatch note ${i + 1}`)) })
      await select(0, 8, "p:first-child")
      await editable.locator("p").first().evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 14))
      await floating.locator("xpath=self::*[@data-side='bottom']").waitFor()
      const bounds = await editable.boundingBox(), menu = await floating.boundingBox()
      assert(menu.x >= bounds.x - 1 && menu.x + menu.width <= bounds.x + bounds.width + 1)
      return { captured, changes: changesAfterFormatting }
    })

    await check("MENTION", "People results are keyboard reachable and stale searches abort", async () => {
      await configure({ value: doc("Delivery update") })
      await select(15)
      await keys(" @m")
      await page.waitForFunction(() => window.kfRichTextProof.searches.some(entry => entry.query === "m"))
      await keys("i")
      const list = root.locator(selector("mention-list"))
      await list.getByRole("option", { name: "Mina Patel" }).waitFor()
      assert.equal(await list.getByRole("option", { name: "Morgan Day" }).count(), 0)
      const active = await editable.getAttribute("aria-activedescendant")
      assert(active, "Textbox identifies the mounted active mention")
      assert.equal(await page.evaluate(id => !!document.getElementById(id), active), true)
      const captured = await shot("mention-list")
      await press("Enter")
      assert.match(await text(), /@Mina Patel/)
      await last("insert-mention", "keyboard")
      assert((await page.evaluate(() => window.kfRichTextProof.searches)).some(({ query, aborted }) => query === "m" && aborted))
      await press("Enter")
      await keys("@error")
      await list.getByText("Suggestions unavailable").waitFor()
      await press("Escape")
      assert.match(await text(), /@error/)
      return { captured, changes: await reasons() }
    })

    await check("SLASH", "Grouped slash menu filters blocks and runs a host command", async () => {
      await configure()
      await editable.focus()
      const slash = root.locator(selector("slash-menu"))
      await keys("/")
      await slash.getByRole("option", { name: /Task list/i }).waitFor()
      await headingIcons(slash)
      assert((await slash.boundingBox()).height <= 321)
      const captured = await shot("slash-menu")
      assert(await slash.getByText("Blocks", { exact: true }).count(), "Group label is visible")
      await keys("task")
      assert.equal(await slash.getByRole("option", { name: /Heading 1/i }).count(), 0)
      await press("Enter")
      assert.equal(await editable.locator(selector("task-item")).count(), 1)
      await configure()
      await editable.focus()
      await keys("/parcel")
      await slash.getByRole("option", { name: /Tracking update/i }).waitFor()
      await press("Enter")
      assert.match(await text(), /Tracking arrives by email\./)
      await last("slash-command", "keyboard")
      return { captured, changes: await reasons() }
    })

    await check("EMOJI", "Colon search inserts an emoji and removes its trigger text", async () => {
      await configure()
      await editable.focus()
      await keys(":smi")
      await root.getByRole("option", { name: /smile/i }).waitFor()
      const screenshot = await shot("emoji-list")
      await press("Enter")
      assert.equal(await text(), "🙂")
      return { screenshot, changes: await reasons() }
    })

    await check("MARKDOWN-INPUT", "Markdown shortcuts are undoable across blocks and marks", async () => {
      const samples = [
        ["# ", "h1"], ["### ", "h3"], ["- ", "ul"], ["3. ", "ol[start='3']"],
        ["[ ] ", selector("task-item")], ["> ", "blockquote"], ["``` ", "pre"],
        ["**bold**", "strong"], ["*italic*", "em"], ["~~strike~~", "s"], ["`code`", "code"],
      ]
      const failures = []
      for (const [source, result] of samples) {
        await configure()
        await editable.focus()
        await keys(source)
        try {
          assert.equal(await editable.locator(result).count(), 1, source)
          await last("input-rule", "keyboard")
          await press(`${mod}+z`)
          assert.match((await text()).trim(), new RegExp(source.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
        } catch (error) { failures.push(`${source}: ${normalizeError(error)}`) }
      }
      assert.deepEqual(failures, [])
      return { samples: samples.length }
    })

    await check("HTML-PASTE", "Representative Docs, Word and safe webpage clipboard fixtures", async () => {
      const details = {}
      for (const [name, markup] of Object.entries(clipboard)) {
        await configure()
        await editable.focus()
        await paste(markup, "Plain fallback")
        const result = await html()
        if (name === "google") {
          assert.equal(await editable.locator("strong").textContent(), "Launch")
          assert.match(result, /<em>.*tomorrow<\/em>/)
          assert.match(result, /<ul>/)
        } else if (name === "word") {
          assert.match(result, /<ol.*?>.*Check Word<\/p>/s)
          assert.doesNotMatch(result, /Mso|mso-list|StartFragment|1\.\s*Check Word/)
        } else {
          assert.match(result, /<h2\b[^>]*>Service update<\/h2>/)
          assert.equal(await editable.locator("a").count(), 1)
          assert.match(await text(), /details/)
          assert.doesNotMatch(result, /onclick|javascript:/i)
        }
        await last("paste")
        await press(`${mod}+z`)
        assert.equal(await text(), "")
        await press(`${mod}+Shift+z`)
        assert.equal(await html(), result)
        details[name] = result
      }
      return details
    })

    await check("MARKDOWN-PASTE", "Markdown paste projects rich content and can be disabled", async () => {
      const markup = "## Delivery\n\n**Ready** today."
      await configure()
      await editable.focus()
      await paste(null, markup)
      await editable.locator("h2").waitFor()
      assert.equal(await editable.locator("h2").textContent(), "Delivery")
      assert.equal(await editable.locator("strong").textContent(), "Ready")
      await last("paste")
      await configure({ features: { markdownPaste: false } })
      await editable.focus()
      await paste(null, markup)
      assert.match(await text(), /\*\*Ready\*\*/, "Disabling Markdown paste preserves source text")
      assert.equal(await editable.locator("strong").count(), 0)
      if (kind === "chromium") {
        await configure()
        await editable.focus()
        // Send the keyboard shortcut with its browser-provided plain clipboard payload.
        await page.keyboard.down(mod)
        await page.keyboard.down("Shift")
        await page.keyboard.press("v")
        await paste(null, markup)
        await page.keyboard.up("Shift")
        await page.keyboard.up(mod)
        assert.match(await text(), /\*\*Ready\*\*/, "Paste as plain text preserves source text")
        assert.equal(await editable.locator("strong").count(), 0)
      }
    })

    await check("TYPOGRAPHY", "Smart typography replaces its typed trigger", async () => {
      await configure()
      await editable.focus()
      await keys('"Delivery" ...')
      assert.match(await text(), /“Delivery” …/)
    })

    await check("TOGGLE", "Details block expands and collapses without losing its contents", async () => {
      await configure({ format: "html", value: "<details open><summary>Collection notes</summary><p>Use the north gate.</p></details>" })
      const details = editable.locator('details, [data-type="details"]').first()
      const trigger = details.getByRole("button").first().or(details.locator("summary")).filter({ visible: true }).first()
      const contents = details.getByText("Use the north gate.", { exact: true })
      await contents.waitFor()
      await select(4, 4, "p")
      await click(trigger)
      await contents.waitFor({ state: "hidden" })
      await click(trigger)
      await contents.waitFor()
      const screenshot = await shot("details")
      await configure({ value: doc("Tomorrow's schedule") })
      await select(0)
      await command("Toggle", "Insert")
      await details.waitFor()
      return { screenshot }
    })

    await check("CALLOUT", "Note, warning and success blocks preserve their content", async () => {
      for (const [name, kind] of [["Note callout", "note"], ["Warning callout", "warning"], ["Success callout", "success"]]) {
        await configure({ value: doc("Check the gate before dispatch") })
        await select(0)
        await command(name, "Insert")
        const callout = editable.locator(`aside[data-rte-callout="${kind}"]`)
        assert.equal(await callout.textContent(), "Check the gate before dispatch")
      }
      return { screenshot: await shot("callout") }
    })

    await check("BLOCK-MENU", "Gutter menu duplicates, copies, converts and deletes blocks", async () => {
      await configure({ value: doc("First dispatch", "Evening dispatch"), toolbar: false })
      const block = editable.getByText("First dispatch", { exact: true })
      if (mobile) await click(block)
      else await block.hover()
      const handle = root.locator(selector("block-handle"))
      await click(handle)
      const menu = root.locator(selector("block-menu"))
      await menu.waitFor()
      const screenshot = await shot("block-menu")
      await click(menu.getByRole("menuitem", { name: "Duplicate", exact: true }))
      assert.equal(await editable.getByText("First dispatch", { exact: true }).count(), 2)
      const openAgain = async () => {
        await menu.waitFor({ state: "detached" })
        const first = editable.locator(":scope > p").first()
        if (mobile) await click(first)
        else {
          await page.mouse.move(0, 0)
          await first.hover()
        }
        await click(handle)
        await menu.waitFor()
      }
      await openAgain()
      if (kind === "chromium") {
        await ctx.grantPermissions(["clipboard-read", "clipboard-write"])
        await click(menu.getByRole("menuitem", { name: "Copy block" }))
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "First dispatch")
        await openAgain()
      }
      await click(menu.getByRole("menuitem", { name: "Delete block" }))
      assert.equal(await editable.getByText("First dispatch", { exact: true }).count(), 1)
      await openAgain()
      await click(menu.getByRole("menuitem", { name: "Turn into" }))
      await click(activeMenu().getByRole("menuitem", { name: "Heading 2", exact: true }))
      assert.equal(await editable.locator("h2").textContent(), "First dispatch")
      await menu.waitFor({ state: "detached" })
      if (mobile) await click(editable.locator("h2"))
      else await editable.locator("h2").hover()
      const insert = root.locator(selector("block-insert"))
      await insert.waitFor()
      const insertBox = await insert.boundingBox(), handleBox = await handle.boundingBox()
      assert(Math.abs(handleBox.x - insertBox.x) >= 27 && insertBox.y === handleBox.y)
      await click(insert)
      await click(activeMenu().getByRole("menuitem", { name: "Code block", exact: true }))
      assert.equal(await editable.locator("h2 + pre + p").textContent(), "Evening dispatch")
      await press(`${mod}+z`)
      assert.equal(await editable.locator("pre").count(), 0)
      return { screenshot, changes: await reasons() }
    })

    await check("BLOCK-DRAG", "Drag a document block by its gutter handle and undo the move", async () => {
      await configure({ value: doc("First dispatch", "Evening dispatch", "Final dispatch") })
      const first = editable.getByText("First dispatch", { exact: true })
      const lastBlock = editable.getByText("Final dispatch", { exact: true })
      await first.hover()
      const handle = root.locator(selector("block-handle"))
      await handle.waitFor()
      const screenshot = await shot("block-handle")
      const source = await handle.boundingBox()
      const destination = await lastBlock.boundingBox()
      const start = { x: source.x + source.width / 2, y: source.y + source.height / 2 }
      const end = { x: destination.x + 10, y: destination.y + destination.height - 3 }
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      try {
        await page.mouse.move(end.x, end.y, { steps: 8 })
        await page.mouse.move(end.x + 2, end.y)
        await page.mouse.move(end.x + 2, end.y)
        await root.locator('[data-editor-drop="after"]').waitFor({ state: "attached" })
      } finally {
        await page.mouse.up()
      }
      await frame(page)
      assert.deepEqual(await editable.locator(":scope > p").allTextContents(), ["Evening dispatch", "Final dispatch", "First dispatch"])
      await editable.focus()
      await press(`${mod}+z`)
      assert.deepEqual(await editable.locator(":scope > p").allTextContents(), ["First dispatch", "Evening dispatch", "Final dispatch"])
      return { screenshot, changes: await reasons() }
    })

    await check("FIND", "Find decorations, next/previous, replace and replace all", async () => {
      await configure({ value: doc("North gate", "South gate", "East gate") })
      await editable.focus()
      await press(`${mod}+f`)
      const bar = root.locator(selector("find-bar"))
      const find = bar.getByRole("textbox", { name: /^Find$/i }).or(bar.getByRole("searchbox"))
      const replacement = bar.getByRole("textbox", { name: /replace with/i })
      await find.fill("gate")
      await frame(page)
      const match = editable.locator("[data-rte-find-match], [data-rte-find-current]")
      const current = () => editable.locator("p:has([data-rte-find-current])").textContent()
      await match.first().waitFor()
      assert.equal(await match.count(), 3)
      assert.match(await bar.locator("output").textContent(), /1 of 3/)
      const firstMatch = await current()
      await click(bar.locator('[data-editor-action="find-next"]'))
      assert.notEqual(await current(), firstMatch)
      await click(bar.locator('[data-editor-action="find-previous"]'))
      assert.equal(await current(), firstMatch)
      const screenshot = await shot("find-replace")
      await replacement.fill("dock")
      await click(bar.locator('[data-editor-action="replace"]'))
      assert.equal(await match.count(), 2)
      await click(bar.locator('[data-editor-action="replace-all"]'))
      assert.equal(await match.count(), 0)
      assert.deepEqual(await editable.locator("p").allTextContents(), ["North dock", "South dock", "East dock"])
      await press("Escape")
      await bar.waitFor({ state: "hidden" })
      return { screenshot, changes: await reasons() }
    })

    await check("TABLE-OF-CONTENTS", "Document example outline tracks headings and navigates to the selection", async () => {
      return example("document", async demo => {
        const outline = demo.getByRole("navigation", { name: "On this page" })
        const heading = outline.getByRole("button", { name: "Shift handoff" })
        await heading.waitFor()
        const screenshot = await shot("document-example", demo)
        await heading.click()
        await demo.waitForFunction(() => {
          const anchor = window.getSelection()?.anchorNode
          return (anchor instanceof Element ? anchor : anchor?.parentElement)?.closest("h2")?.textContent === "Shift handoff"
        })
        await demo.keyboard.insertText("Updated ")
        await outline.getByRole("button", { name: "Updated Shift handoff" }).waitFor()
        return { screenshot }
      })
    })

    await check("COMMENT-SEND", "Comment example sends the accepted draft with the host shortcut", async () => {
      return example("comment", async demo => {
        const input = demo.locator(selector("editable"))
        const rail = demo.locator(selector("toolbar"))
        const send = demo.getByRole("button", { name: "Send", exact: true })
        await rail.locator('[data-command="bold"]').waitFor()
        assert.deepEqual(await rail.locator("[data-command]").evaluateAll(items => items.map(item => item.dataset.command)),
          ["bold", "italic", "link", "bulletList", "code", "more"])
        const screenshot = await shot("comment-example", demo)
        const toolbarBox = await rail.boundingBox(), sendBox = await send.boundingBox()
        assert(Math.abs(toolbarBox.y + toolbarBox.height / 2 - (sendBox.y + sendBox.height / 2)) < 2)
        await input.focus()
        await demo.keyboard.press(`${mod}+Enter`)
        await demo.getByRole("status").filter({ hasText: "Comment sent." }).waitFor()
        await frame(demo)
        assert.equal(await input.textContent(), "")
        return { screenshot }
      })
    })

    await check("NATIVE-INPUT", "Native selection, IME, undo/redo, RTL and spellcheck", async () => {
      await configure({ dir: "rtl", value: doc("مرحبا שלום") })
      await ensureRole(editable, "textbox", fixtureName)
      assert.equal(await editable.evaluate(el => getComputedStyle(el).direction), "rtl")
      assert.equal(await editable.getAttribute("spellcheck"), "true")
      await editable.focus()
      await press(`${mod}+a`)
      await type("Ship the update")
      assert.equal(await text(), "Ship the update")
      await press(`${mod}+z`)
      assert.equal(await text(), "مرحبا שלום")
      await press(`${mod}+Shift+z`)
      assert.equal(await text(), "Ship the update")
      const composition = []
      if (kind === "chromium") {
        const cdp = await ctx.newCDPSession(page)
        for (const [prefix, partial, final] of [["配送：", "にほ", "日本"], ["收货：", "zhong", "中国"]]) {
          await configure({ value: doc(prefix) })
          await select(prefix.length)
          await cdp.send("Input.imeSetComposition", { text: partial, selectionStart: partial.length, selectionEnd: partial.length })
          await cdp.send("Input.imeSetComposition", { text: final, selectionStart: final.length, selectionEnd: final.length })
          await cdp.send("Input.insertText", { text: final })
          await frame(page)
          assert.equal(await text(), prefix + final)
          const events = await reasons()
          assert.deepEqual(events.map(({ reason }) => reason), ["composition-commit"])
          composition.push({ final, events })
          await press(`${mod}+z`)
          assert.equal(await text(), prefix)
        }
        await configure({ value: doc("配送：") })
        await select(3)
        await page.evaluate(() => window.kfRichTextProof.rejectNext())
        await cdp.send("Input.imeSetComposition", { text: "にほ", selectionStart: 2, selectionEnd: 2 })
        await cdp.send("Input.insertText", { text: "日本" })
        await frame(page)
        assert.equal(await text(), "配送：")
        assert.deepEqual((await reasons()).map(event => [event.reason, event.canceled]), [["composition-commit", true]])
        await cdp.detach()
      }
      return { composition, realDevice: "Outside the shared Mac headless test surface" }
    })

    await check("PLACEHOLDER", "Empty document and focused empty line show the placeholder", async () => {
      await configure({ placeholder: "Type / for commands" })
      const hint = "Type / for commands"
      assert.equal(await root.locator(selector("placeholder")).textContent(), "Start writing…")
      await editable.focus()
      await type("Release notes")
      await press("Enter")
      const line = editable.locator("p:last-child")
      assert.equal(await line.textContent(), "")
      assert.equal(await line.getAttribute("data-placeholder"), hint)
      await page.getByRole("button", { name: "Save draft", exact: true }).focus()
      await frame(page)
      assert(!await line.evaluate(el => getComputedStyle(el, "::before").content?.includes("Type / for commands")))
    })

    await check("COUNTS", "Word and grapheme counts include emoji and enforce maxLength", async () => {
      await configure({ maxLength: 6 })
      await editable.focus()
      await type("Café 👩‍💻")
      const count = await root.locator(selector("count")).textContent()
      assert.match(count, /1 word\b/i)
      assert.match(count, /6 character/i)
      await type("x")
      assert.equal(await text(), "Café 👩‍💻")
      await press("Backspace")
      assert.equal(await text(), "Café ")
      return { count }
    })

    await check("INPUT-STATE", "Named multiline input, required/invalid, disabled and read-only", async () => {
      await configure({ required: true, invalid: true })
      await ensureRole(editable, "textbox", fixtureName)
      assert.equal(await editable.getAttribute("aria-multiline"), "true")
      assert.equal(await editable.getAttribute("aria-required"), "true")
      assert.equal(await editable.getAttribute("aria-invalid"), "true")
      assert.equal(await editable.getAttribute("aria-placeholder"), "Write a reply…")
      await configure({ readOnly: true, format: "html", value: '<p><a href="https://example.com/status">Order status</a></p>' })
      assert.equal(await document.getByRole("link", { name: "Order status" }).count(), 1)
      assert.equal(await document.getAttribute("contenteditable"), "false")
      assert.equal(await toolbar.count(), 0)
      await configure({ disabled: true, value: doc("Locked reply") })
      assert.equal(await document.getAttribute("aria-disabled"), "true")
      assert.equal(await document.evaluate(el => el.tabIndex < 0), true)
      assert.equal((await changes()).length, 0)
    })

    await check("VALUE", "Three formats, accepted controlled echoes, cancellation, undo and redo", async () => {
      const details = {}
      for (const [format, value] of [
        ["json", doc("Initial draft")], ["html", "<p>Initial draft</p>"], ["markdown", "Initial draft"],
      ]) {
        await configure({ format, value })
        await select(13)
        await press(".")
        const accepted = await last("input", "keyboard")
        assert.equal(typeof accepted.value, format === "json" ? "object" : "string")
        if (format === "json") assert.equal(accepted.value.version, 1)
        if (format === "html") assert.match(accepted.value, /<p\b[^>]*>Initial draft\.<\/p>/)
        if (format === "markdown") assert.match(accepted.value, /Initial draft\./)
        await page.evaluate(() => window.kfRichTextProof.rejectNext())
        await press("x")
        assert.equal(await text(), "Initial draft.")
        assert.equal((await changes()).at(-1).canceled, true)
        await press(`${mod}+z`)
        assert.equal(await text(), "Initial draft")
        await press(`${mod}+Shift+z`)
        assert.equal(await text(), "Initial draft.")
        details[format] = await reasons()
      }
      await configure({ controlled: false, defaultValue: doc("Uncontrolled draft") })
      await select(18)
      await type(" + input")
      assert.equal(await text(), "Uncontrolled draft + input")
      return details
    })

    await check("SAVE", "Host save state, failed draft and explicit rollback", async () => {
      await configure({ value: doc("Last saved draft") })
      await page.evaluate(() => window.kfRichTextProof.failNextSave())
      await select(16)
      await type(" with unsaved changes")
      await page.locator('[data-proof-save="error"]').waitFor({ state: "attached" })
      assert.equal(await text(), "Last saved draft with unsaved changes")
      assert.match(await root.locator(selector("status")).textContent(), /Couldn.t save/)
      const screenshot = await shot("save-error")
      await click(page.getByRole("button", { name: "Rollback failed draft" }))
      assert.equal(await text(), "Last saved draft")
      await page.evaluate(() => window.kfRichTextProof.failNextSave())
      await select(16)
      await type(" to retry")
      await root.locator(selector("status")).getByRole("button", { name: "Retry" }).click()
      await root.locator(selector("status") + '[data-save-state="saved"]').waitFor()
      assert.equal(await text(), "Last saved draft to retry")
      return { screenshot }
    })

    await check("FEATURES", "Feature flags, heading levels, and StarterKit configuration", async () => {
      await configure({ features: { tables: false, emoji: false }, headingLevels: [1, 2], starterKit: { bold: false } })
      assert.equal(await staticTool("Bold").count(), 0)
      await editable.focus()
      await keys("/")
      const slash = root.locator(selector("slash-menu"))
      assert.equal(await slash.getByRole("option", { name: "Table", exact: true }).count(), 0)
      assert.equal(await slash.getByRole("option", { name: "Heading 3", exact: true }).count(), 0)
      assert.equal(await slash.getByRole("option", { name: "Heading 2", exact: true }).count(), 1)
      await press("Escape")
      await press("Backspace")
      await keys(":smi")
      assert.equal(await root.getByRole("option", { name: /smile/i }).count(), 0)
    })

    await check("MINIMAL", "Toolbar and bubble switches change their surfaces independently", async () => {
      await configure({ value: doc("A short draft"), toolbar: false })
      assert.equal(await toolbar.count(), 0)
      await select(0, 7)
      await root.locator(selector("floating-toolbar")).waitFor()
      await configure({ value: doc("A short draft"), toolbar: true, bubbleMenu: false })
      await select(0, 7)
      assert.equal(await toolbar.count(), 1)
      assert.equal(await root.locator(selector("floating-toolbar")).count(), 0)
    })

    await check("LOCALE", "Local direction and labels reach the accessible toolbar", async () => {
      await configure({ value: doc("رسالة"), dir: "rtl", locale: "ar-EG", labels: { bold: "عريض" } })
      assert.equal(await editable.evaluate(el => getComputedStyle(el).direction), "rtl")
      await select(0, 5)
      await click(staticTool("عريض"))
      assert.equal(await editable.locator("strong").textContent(), "رسالة")
      assert.match(await root.locator(selector("count")).textContent(), /١.*٥/)
    })

    await check("EXTENSIONS", "Custom toolbar, bubble and slash items share one Editor extension API", async () => {
      await configure({ value: doc("Original"), customItems: true })
      await page.waitForFunction(() => !!window.kfRichTextProof.editorInfo())
      assert((await page.evaluate(() => window.kfRichTextProof.editorInfo())).extensions.includes("proofExtension"))
      if (target === "vue" || target === "svelte") {
        await page.waitForFunction(() => window.kfRichTextProof.instanceMatchesReady())
      }
      assert.equal(await toolbar.locator(selector("separator")).count(), 1)
      await select(0, 8)
      await press(`${mod}+b`)
      assert.equal(await pressed("Proof update"), "true")
      await press(`${mod}+b`)
      assert.equal(await pressed("Proof update"), "false")
      await select(8)
      await click(staticTool("Proof update"))
      assert.match(await text(), /OriginalProof update/)
      await select(0, 8)
      const bubble = root.locator(selector("floating-toolbar"))
      await click(bubble.getByRole("button", { name: "Proof update", exact: true }))
      assert.match(await text(), /Proof updateProof update/)
      await select("Proof updateProof update".length)
      await press("Enter")
      await keys("/proof")
      const slash = root.locator(selector("slash-menu"))
      await slash.getByRole("option", { name: /Proof update/i }).waitFor()
      await press("Enter")
      assert.equal(await editable.locator("p").last().textContent(), "Proof update")
      assert.equal(await page.evaluate(() => window.kfRichTextProof.runReadyInsert(" from onReady")), true)
      await frame(page)
      assert.match(await text(), /Proof update from onReady/)
      await press(`${mod}+Shift+8`)
      assert.match(await text(), /from onReadyProof update/)
      await press(`${mod}+Shift+9`)
      assert.match(await text(), /Extension shortcut/)
      const changesMade = await reasons()
      await configure({ format: "html", value: "<pre><code>disabled here</code></pre>", customItems: true })
      await select(0, 0, "pre")
      const disabled = staticTool("Proof update")
      assert.equal(await disabled.isDisabled(), true)
      assert.equal(await disabled.getAttribute("aria-disabled"), "true")
      await disabled.focus()
      await press("Enter")
      assert.equal(await editable.locator("pre").textContent(), "disabled here")
      assert.deepEqual(await changes(), [])
      return { changes: changesMade }
    })

    await check("AGENT", "Agent draft/save, append/link, confirm clear/send and protect secrets", async () => {
      await configure({ agentExcerpt: true })
      const snapshot = () => page.evaluate(() => window.kfRichTextProof.agent.snapshot())
      const act = (steps, approved = false) => page.evaluate(({ steps, approved }) => {
        const fixture = window.kfRichTextProof
        return (approved ? fixture.approvedAgent : fixture.agent).act({ steps })
      }, { steps, approved })
      const draft = await snapshot()
      const entry = draft.find(element => element.component === slug && element.label === fixtureName)
      assert(entry, "Editor is discoverable by accessible name")
      const ref = entry.ref
      assert.equal(entry.value, "[redacted]")
      assert.deepEqual(entry.actions, ["setValue", "insertText", "toggleMark", "setBlock", "insertLink", "clear"])
      const effect = await act([
        { ref, action: "setValue", args: [{ format: "markdown", content: "Hi Morgan,\n\nWe can deliver the replacement by Thursday." }] },
        { ref: "Save draft", action: "press" },
      ])
      assert.equal(effect.ok, true, effect.error?.message)
      await page.locator('[data-proof-save="saved"]').waitFor({ state: "attached" })
      await page.waitForFunction(() => document.querySelector('[data-slot="rich-text-editor-editable"]')
        ?.textContent?.includes("deliver the replacement by Thursday"))
      assert.match(await text(), /deliver the replacement by Thursday/)
      await last("set-content", "agent")
      const summaries = (await snapshot()).filter(element => element.component === `${slug}-summary`)
      assert.equal(summaries.length, 1)
      assert.match(summaries[0].excerpt, /Thursday/)
      assert.equal(summaries[0].wordCount, 9)
      assert.deepEqual(summaries[0].actions, [])
      await page.getByRole("button", { name: "Save draft", exact: true }).focus()
      const append = await act([
        { ref, action: "insertText", args: ["\n\nTracking is available here: ", "end"] },
        { ref, action: "insertLink", args: [{ href: "https://example.com/tracking", text: "Track your order" }, "end"] },
      ])
      assert.equal(append.ok, true, append.error?.message)
      assert.equal(await editable.getByRole("link", { name: "Track your order" }).count(), 1)
      assert.deepEqual((await reasons()).slice(-2).map(entry => entry.source), ["agent", "agent"])
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "Save draft")
      assert.equal((await act([{ ref, action: "toggleMark", args: ["bold", { revision: -1, anchor: 1, head: 2 }] }])).ok, false)
      assert.equal((await act([{ ref, action: "insertLink", args: [{ href: "javascript:void(0)", text: "Invalid" }, "end"] }])).ok, false)
      await page.evaluate(() => window.kfRichTextProof.rejectNext())
      const rejected = await act([{ ref, action: "insertText", args: ["REJECT-ME", "end"] }])
      assert.equal(rejected.ok, false)
      assert.doesNotMatch(await text(), /REJECT-ME/)
      assert.doesNotMatch(JSON.stringify(rejected), /REJECT-ME/)
      const before = await text()
      const noSend = await act([{ ref: "Send reply", action: "press" }])
      assert.equal(noSend.ok, false)
      assert.equal(await page.locator("[data-proof-sent]").getAttribute("data-proof-sent"), "0")
      const sent = await act([{ ref: "Send reply", action: "press" }], true)
      assert.equal(sent.ok, true, sent.error?.message)
      await page.locator('[data-proof-sent="1"]').waitFor({ state: "attached" })
      assert.equal((await act([{ ref, action: "clear" }])).ok, true)
      const confirm = root.getByRole("button", { name: "Clear draft now" })
      await confirm.waitFor()
      const denied = await act([{ ref: "Clear draft now", action: "press" }])
      assert.equal(denied.ok, false)
      assert.equal(await text(), before)
      assert.equal((await act([{ ref: "Clear draft now", action: "press" }], true)).ok, true)
      assert.equal(await text(), "")
      await last("clear", "agent")

      const secret = "PRIVATE-FIXTURE-INGRESS"
      await configure({ value: doc(secret), agentExcerpt: true, privacy: "secret" })
      const privateRead = await page.evaluate(async () => {
        const proof = window.kfRichTextProof
        const entries = proof.agent.snapshot()
        const changes = []
        const unsubscribe = proof.agent.subscribe(change => changes.push(change))
        const editor = entries.find(entry => entry.component === "rich-text-editor")
        const mutation = editor ? await proof.agent.act({ steps: [{
          ref: editor.ref, action: "insertText", args: ["PRIVATE-FIXTURE-APPEND", "end"],
        }] }) : null
        const matches = await proof.agent.query({ text: "PRIVATE-FIXTURE" })
        unsubscribe()
        return { entries, matches, changes, mutation }
      })
      assert.doesNotMatch(JSON.stringify(privateRead), /PRIVATE-FIXTURE/)
      await configure({ readOnly: true, value: doc("Copyable order information") })
      const readOnly = (await snapshot()).find(element => element.component === slug && element.label === fixtureName)
      assert.deepEqual(readOnly?.actions, [])
      const { wordCount, characterCount, excerpt, activeMarks } = summaries[0]
      return {
        snapshot: { label: entry.label, value: entry.value, actions: entry.actions, wordCount, characterCount, excerpt, activeMarks, readOnly: readOnly.actions },
        denied: [noSend.error?.message, denied.error?.message], privateRead,
      }
    })

    await check("KEYBOARD", "Reach and operate the toolbar, slash menu and selection using only keys", async () => {
      await page.reload({ waitUntil: "domcontentloaded" })
      await configure({ toolbar: ["bold", "italic", "insert"] })
      const focused = () => page.evaluate(() => document.activeElement?.dataset.command)
      await press("Tab")
      assert.equal(await focused(), "bold")
      const next = dir === "rtl" ? "ArrowLeft" : "ArrowRight"
      await press(next)
      assert.equal(await focused(), "italic")
      await press(next)
      assert.equal(await focused(), "insert")
      await press("Enter")
      await activeMenu().waitFor()
      await press("Escape")
      await activeMenu().waitFor({ state: "hidden" })
      assert.equal(await focused(), "insert")
      await press("Tab")
      assert(await editable.evaluate(el => el === el.ownerDocument.activeElement))
      await keys("/")
      await root.locator(selector("slash-menu")).getByRole("option", { name: "Heading 2", exact: true }).waitFor()
      await press("ArrowDown")
      await press("Enter")
      await type("Collection windows")
      assert.equal(await editable.locator("h2").textContent(), "Collection windows")
      await press(`${mod}+a`)
      await press(`${mod}+b`)
      assert.equal(await editable.locator("h2 > strong").textContent(), "Collection windows")
      await last("format", "keyboard")
    })

    await check("RESPONSIVE", "Composer/document, one-row toolbar, RTL, touch and reduced motion", async () => {
      await configure({ layout: "composer", value: doc("The revised delivery date is Friday, 4 December."), dir: mobile ? "rtl" : "ltr" })
      const collapsed = await shot("composer")
      await select(29, 35)
      assert.equal(await text(), "The revised delivery date is Friday, 4 December.")
      await configure({ layout: "document", value: doc("Service notes") })
      await editable.focus()
      await openTool("Insert")
      const insert = root.locator(selector("slash-menu"))
      await insert.waitFor()
      if (reduced) {
        const motion = await insert.evaluate(el => {
          const style = getComputedStyle(el)
          return [
            { names: style.transitionProperty, durations: style.transitionDuration },
            { names: style.animationName, durations: style.animationDuration },
          ]
        })
        const disabled = ({ names, durations }) => names.split(",").every(name => name.trim() === "none")
          || durations.split(",").every(duration => Number.parseFloat(duration) === 0)
        assert(motion.every(disabled), JSON.stringify(motion))
      }
      const expanded = await shot("document-insert")
      await press("Escape")
      assert.equal(await root.getAttribute("data-layout"), "document")
      assert.equal(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true)
      const top = await toolbar.getByRole("button").filter({ visible: true }).evaluateAll(elements =>
        elements.map(el => Math.round(el.getBoundingClientRect().top)))
      assert(Math.max(...top) - Math.min(...top) < 3, "Toolbar keys stay on a single row")
      if (mobile) {
        const keys = await toolbar.getByRole("button").filter({ visible: true }).all()
        const minimum = Math.min(...await Promise.all(keys.map(async key => (await key.boundingBox())?.height ?? Infinity)))
        assert(minimum >= 32 && minimum <= 33, `Touch tool was ${minimum}px`)
        await click(staticTool("More"))
        await activeMenu().waitFor()
      }
      assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), reduced)
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains("dark")), dark)
      return { screenshots: [collapsed, expanded], mobile, reduced }
    })

    await check("STICKY-TOOLBAR", "Sticky toolbar stays above the document surface", async () => {
      await configure({ layout: "document", value: doc(...Array.from({ length: 28 }, (_, i) => `Dispatch update ${i + 1}`)), toolbarSticky: true })
      assert.equal(await toolbar.evaluate(el => getComputedStyle(el).position), "sticky")
      assert.equal(await toolbar.getAttribute("data-stuck"), null)
      await page.evaluate(() => window.scrollTo(0, 200))
      await toolbar.locator("xpath=self::*[@data-stuck]").waitFor()
      assert.notEqual(await toolbar.evaluate(el => getComputedStyle(el).boxShadow), "none")
      await page.evaluate(() => window.scrollTo(0, 0))
      await configure({ layout: "document", value: doc("A long draft"), toolbarSticky: false })
      assert.notEqual(await toolbar.evaluate(el => getComputedStyle(el).position), "sticky")
    })

    await check("POPUP-MOTION", "An exiting popup is inert and removes itself", async () => {
      await configure({ toolbar: ["insert"] })
      await editable.focus()
      await openTool("Insert")
      const insert = root.locator(selector("slash-menu"))
      const exit = await insert.evaluate(async el => {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
        await Promise.resolve()
        return { ending: el.hasAttribute("data-ending-style"), inert: el.inert }
      })
      if (!reduced) assert.deepEqual(exit, { ending: true, inert: true })
      await insert.waitFor({ state: "detached" })
      return { ...exit, reduced }
    })

    await check("LATENCY", "1,000-block typing latency for controlled JSON, HTML and Markdown", async () => {
      const hostLoad = loadavg()
      const idleFrames = latencySummary(await page.evaluate(async () => {
        const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve))
        const intervals = []
        let previous = await nextFrame()
        for (let index = 0; index < 40; index++) {
          const now = await nextFrame()
          intervals.push(now - previous)
          previous = now
        }
        return intervals
      }))
      console.log(`  idle frame intervals ${idleFrames.p50.toFixed(1)} ms p50 · ${idleFrames.p95.toFixed(1)} ms p95`)
      const line = "Delivery status stays visible across all the release verification steps"
      const lines = Array(1000).fill(line)
      const samples = []
      for (const [format, value] of [
        ["json", doc(...lines)], ["html", lines.map(text => `<p>${text}</p>`).join("")],
        ["markdown", lines.join("\n\n")],
      ]) {
        await configure({ format, value, layout: "document" })
        assert.equal(await editable.locator(":scope > p").count(), 1000)
        await select(line.length, line.length, "p:last-child")
        await editable.evaluate(el => {
          window.richTextLatency = []
          el.addEventListener("keydown", event => {
            if (event.key !== "x") return
            const began = performance.now()
            requestAnimationFrame(() => window.richTextLatency.push(performance.now() - began))
          })
        })
        const warmup = 10
        const measured = 40
        for (let index = 0; index < warmup + measured; index++) await press("x")
        const raw = await page.evaluate(() => window.richTextLatency)
        assert.equal(raw.length, warmup + measured)
        assert.equal(await editable.locator("p").last().textContent(), line + "x".repeat(warmup + measured))
        const result = {
          format, blocks: 1000, words: 10000, samples: measured, ...latencySummary(raw.slice(warmup)),
        }
        samples.push(result)
        console.log(`  ${format} ${result.p50.toFixed(1)} ms p50 · ${result.p95.toFixed(1)} ms p95 · ${result.max.toFixed(1)} ms max`)
      }
      assert.deepEqual(errors, [])
      return { samples, idleFrames, hostLoad, boundary: "keydown to first requestAnimationFrame" }
    })

    await check("LARGE-DOCUMENT", "Edit and undo in 1,000-block controlled JSON, HTML and Markdown documents", async () => {
      const line = "Delivery status stays visible across all the release verification steps"
      const lines = Array(1000).fill(line)
      for (const [format, value] of [
        ["json", doc(...lines)], ["html", lines.map(text => `<p>${text}</p>`).join("")],
        ["markdown", lines.join("\n\n")],
      ]) {
        await configure({ format, value })
        assert.equal(await editable.locator(":scope > p").count(), 1000)
        await select(line.length, line.length, "p:last-child")
        await press(".")
        assert.equal(await editable.locator("p").last().textContent(), line + ".")
        assert.equal(await editable.locator("p").first().textContent(), line)
        await last("input", "keyboard")
        await press(`${mod}+z`)
        assert.equal(await editable.locator("p").last().textContent(), line)
        assert.equal(await editable.locator(":scope > p").count(), 1000)
      }
      return { blocks: 1000, formats: ["json", "html", "markdown"] }
    })

    await check("ARIA", "UI SDK checker plus direct textbox/table semantics", async () => {
      const checks = {}
      const inlineListboxFindings = {}
      async function inlineListbox(part) {
        const listbox = root.locator(selector(part))
        await listbox.waitFor()
        try {
          await pattern(part, "listbox")
        } catch (error) {
          const problems = String(error.message).split("\n").filter(line => line.startsWith("- "))
          assert(problems.length && problems.every(line => /has no tab stop|End should move focus|should move focus to.*starts with/.test(line)), error.message)
          inlineListboxFindings[part] = problems
        }
        await editable.focus()
        await press("ArrowDown")
        const id = await editable.getAttribute("aria-activedescendant")
        assert(id, "The textbox points at a mounted option")
        assert.equal(await editable.getAttribute("aria-controls"), await listbox.getAttribute("id"))
        assert(await listbox.evaluate((element, id) => {
          const option = element.ownerDocument.getElementById(id)
          return element.contains(option) && option?.getAttribute("role") === "option"
        }, id))
        assert(await editable.evaluate(element => element.ownerDocument.activeElement === element))
      }
      async function verify(name, make) {
        try { await make(); checks[name] = "PASS" }
        catch (error) { checks[name] = normalizeError(error) }
      }
      await configure({ value: doc("Review the delivery date") })
      await verify("toolbar", async () => pattern("toolbar", "toolbar"))
      await verify("textbox", async () => {
        await ensureRole(editable, "textbox", fixtureName)
        assert.equal(await editable.getAttribute("aria-multiline"), "true")
      })
      await verify("group", async () => ensureRole(root, "group", fixtureName))
      await verify("floating-toolbar", async () => {
        await select(0, 6)
        await pattern("floating-toolbar", "toolbar")
      })
      await configure({ toolbar: ["insert"] })
      await verify("insert-menu", async () => {
        await editable.focus()
        await staticTool("Insert").focus()
        await press("Enter")
        await pattern("slash-menu", "menu")
      })
      await configure()
      await verify("slash-listbox", async () => {
        await editable.focus()
        await keys("/")
        await inlineListbox("slash-menu")
      })
      await configure()
      await verify("mention-listbox", async () => {
        await editable.focus()
        await keys("@mi")
        await root.getByRole("option", { name: "Mina Patel" }).waitFor()
        await inlineListbox("mention-list")
      })
      await configure()
      await verify("emoji-listbox", async () => {
        await editable.focus()
        await keys(":smi")
        await root.getByRole("option", { name: /smile/i }).waitFor()
        await inlineListbox("slash-menu")
      })
      await configure()
      await verify("link-dialog", async () => {
        await editable.focus()
        await press(`${mod}+k`)
        await pattern("link-popover", "dialog")
      })
      await configure()
      await verify("image-dialog", async () => {
        await editable.focus()
        await command("Image", "Insert")
        await pattern("image-dialog", "dialog")
      })
      await configure({ value: doc("Old draft") })
      await verify("clear-dialog", async () => {
        await editable.focus()
        await command("Clear draft")
        await pattern("clear-dialog", "alertdialog")
      })
      await configure()
      await verify("table-and-menu", async () => {
        await editable.focus()
        await insertTable()
        assert.equal(await editable.getByRole("table").getByRole("columnheader").count(), 3)
        await editable.locator("th p").first().click()
        await openTool("Table tools")
        await pattern("table-menu", "menu")
      })
      await configure()
      await verify("table-picker-dialog", async () => {
        await editable.focus()
        await command("Table", "Insert")
        await pattern("table-picker", "dialog")
      })
      await configure({ value: doc("Notes for dispatch") })
      await verify("block-menu", async () => {
        await editable.focus()
        await page.keyboard.press("Alt+Shift+b")
        await page.keyboard.press("Enter")
        await pattern("block-menu", "menu")
      })
      await configure({ value: doc("Check routing") })
      await verify("task-checkbox", async () => {
        await editable.focus()
        await command("Task list")
        const checkbox = editable.getByRole("checkbox", { name: "Check routing" })
        await checkbox.evaluate(el => window.kfRichTextProof.checkPattern(el, "checkbox"))
      })
      assert(Object.values(checks).every(check => check === "PASS"), JSON.stringify(checks, null, 2))
      return { checks, inlineListboxFindings }
    })
  } catch (error) {
    results.push({ id: "BOOT", name: "Open live fixture", status: "FAIL", error: normalizeError(error) })
    console.log(`${kind}/${target}/${profile} FAIL BOOT ${normalizeError(error)}`)
  } finally {
    await ctx.close()
  }
  return { target, profile, results, errors }
}

for (const [target, route] of Object.entries(targets)) {
  if (!install && !route) throw new Error(`Set KF_EDITOR_${target.toUpperCase()}_URL to the ${target} v2 proof fixture.`)
}
const requestedProfiles = csv(process.env.KF_EDITOR_PROFILES)
for (const profile of requestedProfiles ?? []) {
  if (!(profile in profiles)) throw new Error(`Unsupported editor profile ${profile}`)
}
await mkdir(output, { recursive: true })
const caseNames = [...only].join("-")
const matrixName = [
  browserKinds.join("-"), install ? installName : chosen.join("-"),
  requestedProfiles?.join("-"), caseNames.length > 160 ? `${only.size}-selected` : caseNames || "all",
  skipLatency && "without-latency",
].filter(Boolean).join("-")
const evidence = path.join(output, `${matrixName}.json`)
const matrix = []
const saveEvidence = () => writeFile(evidence, JSON.stringify(matrix, null, 2) + "\n")
for (const kind of browserKinds) {
  const driver = browsers[kind]
  if (!driver) throw new Error(`Unsupported browser ${kind}`)
  let browser
  try {
    browser = await driver.launch({ headless: true, timeout: 15000, ...(kind === "chromium" ? { channel: "chrome" } : {}) })
  } catch (error) {
    const message = normalizeError(error)
    const status = /Executable doesn't exist/.test(message) ? "NOT INSTALLED" : "LAUNCH FAILED"
    matrix.push({ kind, status, message })
    await saveEvidence()
    console.log(`${kind} ${status} ${message}`)
    continue
  }
  const groups = []
  matrix.push({ kind, version: browser.version(), groups })
  try {
    for (const target of install ? [installName] : chosen) {
      const allProfiles = kind === "chromium" && !install && process.env.KF_EDITOR_DESKTOP_ONLY !== "1"
        ? Object.keys(profiles)
        : ["desktop"]
      for (const profile of requestedProfiles ?? allProfiles) {
        const selected = only.size || profile === "desktop" || install ? only : profile === "rtl" ? rtlCases : compactCases
        groups.push(await suite(browser, kind, target, profile, selected))
        await saveEvidence()
      }
    }
  } finally { await browser.close() }
}
const baseline = compare ? JSON.parse(await readFile(compare, "utf8")) : matrix
let parityChecked = 0
let parityFailed = 0
for (const { kind, groups } of install ? [] : matrix) {
  const references = baseline.find(browser => browser.kind === kind)?.groups ?? []
  for (const group of groups ?? []) {
    if (group.target === "react") continue
    const reference = references.find(item => item.target === "react" && item.profile === group.profile)
    if (!reference && !compare) continue
    group.parity = []
    for (const result of group.results.filter(result => result.status === "PASS")) {
      const expected = reference?.results.find(candidate => candidate.id === result.id && candidate.status === "PASS")
      try {
        assert(expected, "React baseline needs a passing result for the same browser, profile and case")
        // The SDK's ARIA checker dispatches synthetic keys. Compare its pattern checks separately from user edits.
        if (result.id === "ARIA") assert.deepEqual(result.details?.checks, expected.details?.checks)
        else assert.deepEqual(result.transcript, expected.transcript)
        assert.deepEqual(result.details?.snapshot, expected.details?.snapshot)
        group.parity.push({ id: result.id, status: "PASS" })
        parityChecked++
      } catch (error) {
        group.parity.push({ id: result.id, status: "FAIL", error: normalizeError(error) })
        parityFailed++
        console.error(`${kind}/${group.target}/${group.profile} change or snapshot parity failed for ${result.id}\n${normalizeError(error)}`)
      }
    }
  }
}
await saveEvidence()
const allGroups = matrix.flatMap(browser => browser.groups ?? [])
const all = allGroups.flatMap(group => group.results)
const passed = all.filter(result => result.status === "PASS").length
const failed = all.filter(result => result.status === "FAIL").length
const unavailable = matrix.filter(browser => browser.status).length
const errors = allGroups.reduce((sum, group) => sum + group.errors.length, 0)
const unknown = !declaredCases.size ? [] : [...only].filter(name => !declaredCases.has(name))
if (unknown.length) console.error(`Unknown editor cases ${unknown.join(", ")}`)
if (parityChecked || parityFailed) console.log(`${parityChecked} matching React transcripts, snapshots, or ARIA checks · ${parityFailed} differences.`)
console.log(`${passed} passed · ${failed} failed · ${unavailable} browsers unavailable · ${errors} console/page errors. Evidence: ${evidence}`)
if (failed || parityFailed || errors || unknown.length || !all.length || matrix.some(browser => browser.kind === "chromium" && browser.status)) process.exitCode = 1
