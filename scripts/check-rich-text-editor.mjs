/* Shared browser proof for the live editor. Run from the worktree with the Stage 2 ports.
   Set KF_EDITOR_TARGETS to choose frameworks, KF_EDITOR_BROWSERS to choose browser engines,
   or set KF_EDITOR_INSTALL_URL for the isolated fresh-install smoke. */
import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { chromium, firefox, webkit } from "playwright-core"

const slug = "rich-text-editor"
const fixtureName = "Reply to Morgan"
const output = process.env.KF_EDITOR_EVIDENCE ?? "/private/tmp/claude-501/kf-rich-text-editor-scratch/stage2-proof"
const browserKinds = (process.env.KF_EDITOR_BROWSERS ?? "chromium,webkit,firefox").split(",")
const chosen = (process.env.KF_EDITOR_TARGETS ?? "react,vue,svelte").split(",")
const only = new Set((process.env.KF_EDITOR_CASES ?? "").split(",").filter(Boolean))
const install = process.env.KF_EDITOR_INSTALL_URL
const timeout = Number(process.env.KF_EDITOR_TIMEOUT ?? 12_000)
const mod = process.platform === "darwin" ? "Meta" : "Control"
const browsers = { chromium, firefox, webkit }
const url = {
  react: `http://localhost:${process.env.KF_LAB_PORT || 4751}/scripts/tests/fixtures/rich-text-editor-react.html`,
  vue: `http://localhost:${process.env.KF_VUE_TEST_PORT || 4757}/#/${slug}-proof/usage`,
  svelte: `http://localhost:${process.env.KF_SVELTE_TEST_PORT || 4755}/#/${slug}-proof`,
}

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMwTFj1HwAEPAI7MZ3h2gAAAABJRU5ErkJggg==", "base64")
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
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

async function suite(browser, kind, target, mobile = false) {
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    hasTouch: mobile,
    colorScheme: mobile ? "dark" : "light",
    reducedMotion: mobile ? "reduce" : "no-preference",
  })
  await ctx.route("https://example.com/rich-text-editor-test.png", route => route.fulfill({ body: png, contentType: "image/png" }))
  await ctx.addInitScript(({ mobile }) => {
    if (mobile) document.addEventListener("DOMContentLoaded", () => document.documentElement.classList.add("dark"), { once: true })
  }, { mobile })
  const page = await ctx.newPage()
  page.setDefaultTimeout(timeout)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    const text = message.text()
    if (["error", "warning"].includes(message.type()) &&
      !/favicon\.ico/.test(message.location().url) &&
      !/Download (the )?(React|Vue) DevTools/.test(text)) errors.push(text)
  })
  const results = []
  const root = page.locator(`[data-rich-text-proof] ${selector("")}`).first()
  const editable = root.locator(selector("editable"))
  const document = root.locator(selector("document"))
  const toolbar = root.locator(selector("toolbar"))
  const staticTool = name => toolbar.getByRole("button", { name, exact: true })
  const activeMenu = () => root.getByRole("menu")
  const click = locator => mobile ? locator.tap() : locator.click()
  const shot = async name => {
    const file = path.join(output, `${kind}-${target}-${mobile ? "390-dark-reduced" : "1280-light"}-${name}.png`)
    await root.screenshot({ path: file, timeout, animations: "disabled" })
    return file
  }
  const pressed = name => staticTool(name).getAttribute("aria-pressed")
  const press = async key => { await page.keyboard.press(key); await frame(page) }
  const type = async text => { await page.keyboard.insertText(text); await frame(page) }
  const keys = async text => { await page.keyboard.type(text); await frame(page) }
  const text = () => editable.textContent()
  const html = () => editable.innerHTML()
  const changes = () => page.evaluate(() => window.kfRichTextProof.changes)
  const reasons = async () => (await changes()).map(({ reason, source, canceled }) => ({ reason, source, canceled }))
  const last = async (reason, source) => {
    const value = (await changes()).at(-1)
    assert.equal(value?.reason, reason)
    if (source) assert.equal(value.source, source)
    assert.equal(value.canceled, false)
    return value
  }
  const ensureRole = async (locator, role, label) => {
    const shape = await locator.evaluate(el => ({
      role: el.getAttribute("role"),
      label: el.getAttribute("aria-label") ?? el.ownerDocument.getElementById(el.getAttribute("aria-labelledby"))?.textContent?.trim(),
    }))
    assert.equal(shape.role, role)
    assert.equal(shape.label, label)
  }
  const configure = async (options = {}) => {
    const epoch = await page.evaluate(options => {
      window.kfRichTextProof.configure(options)
      return window.kfRichTextProof.state().epoch
    }, options)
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
  const command = async (name, panel = "More") => {
    await click(staticTool(panel))
    await click(activeMenu().getByRole("menuitem", { name, exact: true }))
    await frame(page)
  }
  const paste = async (markup, plain, file = null, drop = false) => {
    await editable.evaluate((el, { markup, plain, file, drop }) => {
      const data = new DataTransfer()
      if (typeof markup === "string") data.setData("text/html", markup)
      if (typeof plain === "string") data.setData("text/plain", plain)
      if (file) data.items.add(new File([new Uint8Array(file.data)], file.name, { type: "image/png" }))
      const options = { bubbles: true, cancelable: true }
      const { left, top } = el.getBoundingClientRect()
      const event = drop
        ? new DragEvent("drop", { ...options, dataTransfer: data, clientX: left + 24, clientY: top + 30 })
        : new ClipboardEvent("paste", { ...options, clipboardData: data })
      // Preserve the same fixture payload when a browser drops synthetic clipboard data.
      if (!drop && event.clipboardData !== data) Object.defineProperty(event, "clipboardData", { value: data })
      el.dispatchEvent(event)
    }, { markup, plain, file, drop })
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
    if (only.size && !only.has(id)) return
    try {
      const details = await run()
      results.push({ id, name, status: "PASS", details })
    } catch (error) {
      results.push({
        id, name, status: "FAIL", error: normalizeError(error),
        html: await editable.first().innerHTML({ timeout: 500 }).catch(() => undefined),
        changes: await reasons().catch(() => []),
      })
    }
    const result = results.at(-1)
    console.log(`${kind}/${target}${mobile ? "/390" : ""} ${result.status} ${id} ${name}${result.error ? "\n" + result.error : ""}`)
  }
  try {
    await page.goto(install || url[target], { waitUntil: "commit", timeout: 60000 })
    if (install) {
      const surface = page.locator(selector("editable")).first()
      await surface.waitFor()
      await surface.focus()
      await page.keyboard.press(`${mod}+a`)
      await type("Installed reply")
      await page.keyboard.press(`${mod}+a`)
      await press(`${mod}+b`)
      assert.match(await surface.innerHTML(), /<strong>Installed reply<\/strong>/i)
      await press(`${mod}+z`)
      assert.doesNotMatch(await surface.innerHTML(), /<strong>/i)
      results.push({ id: "M14", name: "Installed registry smoke", status: "PASS" })
      return { target, mobile, results, errors }
    }
    await page.waitForFunction(() => !!window.kfRichTextProof, null, { timeout: 60000 })
    await root.waitFor()

    await check("M01", "Inline marks, mixed state, six heading levels and clear formatting", async () => {
      await configure({ format: "html", value: "<p><strong>Launch</strong> <em>window</em></p>" })
      await select(0, 13)
      assert.equal(await pressed("Bold"), "mixed")
      await click(staticTool("Bold"))
      assert.equal((await editable.locator("strong").allTextContents()).join(""), "Launch window")
      await select(0, 13)
      await press(`${mod}+b`)
      assert.equal(await editable.locator("strong").count(), 0)
      await last("format", "keyboard")
      await command("Strikethrough")
      assert.equal(await editable.locator("s, del").allTextContents().then(parts => parts.join("")), "Launch window")
      await command("Inline code")
      assert.equal(await editable.locator("code").allTextContents().then(parts => parts.join("")), "Launch window")
      assert.equal(await editable.locator("em, s, del").count(), 0)
      await command("Clear formatting")
      assert.equal(await editable.locator("code, em, s, del, strong").count(), 0)
      for (let level = 1; level <= 6; level++) {
        await command(`Heading ${level}`)
        assert.equal(await editable.locator(`h${level}`).textContent(), "Launch window")
      }
      await command("Paragraph")
      await select(6)
      await press("Shift+Enter")
      assert.equal(await editable.locator("p > br:not(.ProseMirror-trailingBreak)").count(), 1)
      return { changes: await reasons() }
    })

    await check("M02", "Nested, numbered and task lists, quote, code language and divider", async () => {
      await configure({ format: "html", value: '<ol start="4"><li><p>Prepare</p></li><li><p>Publish</p></li></ol>' })
      await select(1, 1, "li:nth-child(2) > p")
      await press("Tab")
      assert.equal(await editable.locator("ol ol li").textContent(), "Publish")
      await press("Shift+Tab")
      assert.equal(await editable.locator("ol > li").count(), 2)
      assert.equal(await editable.locator("ol").getAttribute("start"), "4")
      await configure({ format: "html", value: "<p>Verify changes</p>" })
      await select(0)
      await command("Task list", "Insert")
      const checkbox = editable.getByRole("checkbox", { name: "Verify changes" })
      await click(checkbox)
      assert.equal(await checkbox.isChecked(), true)
      await press(`${mod}+z`)
      assert.equal(await checkbox.isChecked(), false)
      await command("Quote", "Insert")
      assert.match(await html(), /<blockquote>/i)
      await configure({ format: "html", value: "<p>const ready = true</p>" })
      await select(0)
      await command("Code · javascript")
      assert.match(await html(), /language-javascript|data-rte-language="javascript"/)
      await page.keyboard.press("End")
      await keys(" **literal**")
      assert.match(await editable.locator("pre").textContent(), /\*\*literal\*\*/)
      await click(root.getByRole("button", { name: "Preview", exact: true }))
      assert(await root.locator(selector("preview")).locator("pre code span").count() > 0, "Highlighted code preview")
      await configure()
      await editable.focus()
      await command("Divider", "Insert")
      assert.equal(await editable.locator("hr").count(), 1)
      return { changes: await reasons() }
    })

    await check("M03", "Keyboard link create/edit/unlink and safe named text styles", async () => {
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
      await click(popover.getByRole("button", { name: "Remove link" }))
      assert.equal(await editable.locator("a").count(), 0)
      await select(0, 18)
      for (const name of ["Color · red", "Highlight · yellow", "Font · mono", "Size · large", "Superscript", "Subscript"]) await command(name)
      assert.equal(await editable.locator("sub").textContent(), "Track the shipment")
      assert.equal(await editable.locator("sup").count(), 0)
      await command("Align center")
      await command("Right to left")
      assert.equal(await editable.locator("p").evaluate(el => getComputedStyle(el).textAlign), "center")
      assert.equal(await editable.locator("p").evaluate(el => getComputedStyle(el).direction), "rtl")
      await command("Clear formatting")
      assert.equal(await text(), "Track the shipment")
      assert.equal(await editable.locator("sub, sup, [style*='font-size'], [style*='background-color']").count(), 0)
      return { changes: await reasons() }
    })

    await check("M04", "Image URL, file, clipboard, drop, retry and no persisted pending node", async () => {
      await configure()
      await editable.focus()
      await command("Image", "Insert")
      const dialog = root.locator(selector("image-dialog"))
      await dialog.getByLabel("Image URL").fill("https://example.com/rich-text-editor-test.png")
      await dialog.getByLabel("Alt text").fill("Updated delivery label")
      await click(dialog.getByRole("button", { name: "Insert image" }))
      assert.equal(await editable.getByRole("img", { name: "Updated delivery label" }).count(), 1)
      await last("insert-image")
      await configure()
      await editable.focus()
      await page.evaluate(() => window.kfRichTextProof.failNextUpload())
      await command("Image", "Insert")
      await dialog.getByLabel("Image file").setInputFiles({ name: "label.png", mimeType: "image/png", buffer: png })
      await dialog.getByLabel("Alt text").fill("Shipping label")
      await click(dialog.getByRole("button", { name: "Insert image" }))
      const uploads = root.locator(selector("upload-status"))
      await uploads.getByRole("button", { name: "Retry", exact: true }).waitFor()
      assert.deepEqual(await changes(), [], "Failed provisional upload stays out of the serialized draft")
      const failure = await shot("upload-failed")
      await click(uploads.getByRole("button", { name: "Retry", exact: true }))
      await editable.getByRole("img", { name: "Shipping label" }).waitFor()
      await last("upload-complete")
      await configure()
      await editable.focus()
      const file = { name: "slow.png", data: [...png] }
      await paste(null, "Copied text", file)
      await uploads.getByLabel("Alt text").fill("Pasted label")
      await click(uploads.getByRole("button", { name: /Insert image|Upload image/ }))
      await editable.getByRole("img", { name: "Pasted label" }).waitFor()
      assert.match(await text(), /Copied text/)
      await paste(null, null, { ...file, name: "dropped.png" }, true)
      await click(uploads.getByRole("button", { name: "Remove", exact: true }))
      assert.equal(await editable.locator("img").count(), 1)
      return { failure, uploads: await page.evaluate(() => window.kfRichTextProof.uploads), changes: await reasons() }
    })

    await check("M05", "Native rectangular table, headers, cell navigation and history", async () => {
      await configure({ layout: "document" })
      await editable.focus()
      await command("Table", "Insert")
      const table = editable.locator("table")
      assert.equal(await table.locator("tr").count(), 3)
      assert.equal(await table.locator("th").count(), 3)
      assert.equal(await table.locator('th[scope="col"]').count(), 3)
      await table.locator("th").first().locator("p").click()
      await type("Release")
      await press("Tab")
      await type("Owner")
      assert.match(await table.locator("th").nth(1).textContent(), /Owner/)
      await command("Insert row below", "Table tools")
      assert.equal(await table.locator("tr").count(), 4)
      await command("Insert column after", "Table tools")
      assert.equal(await table.locator("tr").first().locator("th,td").count(), 4)
      await command("Toggle header row", "Table tools")
      assert.equal(await table.locator("th").count(), 0)
      await command("Delete column", "Table tools")
      assert.equal(await table.locator("tr").first().locator("td").count(), 3)
      await command("Delete row", "Table tools")
      assert.equal(await table.locator("tr").count(), 3)
      await command("Delete table", "Table tools")
      assert.equal(await table.count(), 0)
      await last("table-command")
      await press(`${mod}+z`)
      assert.equal(await table.count(), 1)
      await last("undo", "keyboard")
      assert.equal(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true)
      return { shot: await shot("table"), changes: await reasons() }
    })

    await check("M06", "Selection tools, async mention stale reply, and host slash command", async () => {
      await configure({ value: doc("Delivery update") })
      await select(0, 8)
      const floating = root.locator(selector("floating-toolbar"))
      await floating.waitFor()
      const captured = await shot("selection")
      await press("Alt+F10")
      assert.equal(await floating.evaluate(el => el.contains(el.ownerDocument.activeElement)), true)
      await press("Escape")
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
      await press("Enter")
      assert.match(await text(), /@Mina Patel/)
      await last("insert-mention", "keyboard")
      assert((await page.evaluate(() => window.kfRichTextProof.searches)).some(({ query, aborted }) => query === "m" && aborted))
      await press("Enter")
      await keys("/parcel")
      const slash = root.locator(selector("slash-menu"))
      await slash.getByRole("option", { name: "Tracking update" }).waitFor()
      await press("Enter")
      assert.match(await text(), /Tracking arrives by email\./)
      await last("slash-command", "keyboard")
      await press("Enter")
      await keys("@error")
      await list.getByText("Suggestions unavailable").waitFor()
      await press("Escape")
      assert.match(await text(), /@error/)
      return { captured, changes: await reasons() }
    })

    await check("M07", "Markdown shortcuts, literal undo and suppressed rules in code", async () => {
      const samples = [
        ["# ", "h1"], ["###### ", "h6"], ["- ", "ul"], ["3. ", "ol[start='3']"],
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

    await check("M08", "Representative Docs, Word, webpage and plain clipboard fixtures", async () => {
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
      await configure()
      await editable.focus()
      await paste(null, "**remains literal**")
      assert.equal(await text(), "**remains literal**")
      assert.equal(await editable.locator("strong").count(), 0)
      return details
    })

    await check("M09", "Native selection, IME, undo/redo, RTL and autocorrection settings", async () => {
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
        await cdp.detach()
      }
      return { composition, realDevice: "Outside the shared Mac headless test surface" }
    })

    await check("M10", "Named multiline input, required/invalid, counts and disabled/read-only", async () => {
      await configure({ required: true, invalid: true })
      await ensureRole(editable, "textbox", fixtureName)
      assert.equal(await editable.getAttribute("aria-multiline"), "true")
      assert.equal(await editable.getAttribute("aria-required"), "true")
      assert.equal(await editable.getAttribute("aria-invalid"), "true")
      assert.equal(await editable.getAttribute("aria-placeholder"), "Write a reply…")
      assert.equal(await root.locator(selector("placeholder")).getAttribute("aria-hidden"), "true")
      await editable.focus()
      await type("Café 👩‍💻")
      const count = await root.locator(selector("count")).textContent()
      assert.match(count, /1 word\b/i)
      assert.match(count, /6 character/i)
      await configure({ readOnly: true, format: "html", value: '<p><a href="https://example.com/status">Order status</a></p>' })
      assert.equal(await document.getByRole("link", { name: "Order status" }).count(), 1)
      assert.equal(await document.getAttribute("contenteditable"), "false")
      assert.equal(await toolbar.count(), 0)
      await configure({ disabled: true, value: doc("Locked reply") })
      assert.equal(await document.getAttribute("aria-disabled"), "true")
      assert.equal(await document.evaluate(el => el.tabIndex < 0), true)
      assert.equal((await changes()).length, 0)
      return { count }
    })

    await check("M11", "Three value formats, accepted echoes, canceled input and save rollback", async () => {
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
      await configure({ value: doc("Last saved draft") })
      await page.evaluate(() => window.kfRichTextProof.failNextSave())
      await select(16)
      await type(" with unsaved changes")
      await page.locator('[data-proof-save="error"]').waitFor({ state: "attached" })
      assert.equal(await text(), "Last saved draft with unsaved changes")
      assert.match(await root.locator(selector("status")).textContent(), /Draft not saved/)
      await click(page.getByRole("button", { name: "Rollback failed draft" }))
      assert.equal(await text(), "Last saved draft")
      await configure({ controlled: false, defaultValue: doc("Uncontrolled draft") })
      await select(18)
      await type(" + input")
      assert.equal(await text(), "Uncontrolled draft + input")
      return details
    })

    await check("M12", "Agent draft/save, append/link, confirm clear/send and protect secrets", async () => {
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
      return { exposed: entry.actions, denied: [noSend.error?.message, denied.error?.message], privateRead }
    })

    await check("M13", "Composer/document, expand/preview, RTL, touch and reduced motion", async () => {
      await configure({ value: doc("The revised delivery date is Friday, 4 December."), dir: mobile ? "rtl" : "ltr" })
      const collapsed = await shot("composer")
      await select(29, 35)
      const before = await text()
      const expand = root.getByRole("button", { name: "Expand", exact: true })
      await click(expand)
      assert.notEqual(await root.getAttribute("data-expanded"), null)
      assert.equal(await text(), before)
      await click(root.getByRole("button", { name: "Collapse", exact: true }))
      assert.equal(await root.getAttribute("data-expanded"), null)
      assert.equal(await text(), before)
      await click(root.getByRole("button", { name: "Preview", exact: true }))
      await root.getByRole("region", { name: "Document preview" }).waitFor()
      assert.equal(await root.locator(selector("preview")).textContent(), before)
      assert.equal(await editable.isVisible(), false)
      await click(root.getByRole("button", { name: "Write", exact: true }))
      assert.equal(await text(), before)
      await configure({ layout: "document", value: doc("Service notes") })
      await editable.focus()
      await click(staticTool("Insert"))
      const expanded = await shot("document-insert")
      await press("Escape")
      assert.equal(await root.getAttribute("data-layout"), "document")
      assert.equal(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true)
      if (mobile) {
        const keys = await toolbar.getByRole("button").all()
        const minimum = Math.min(...await Promise.all(keys.map(async key => (await key.boundingBox())?.height ?? Infinity)))
        assert(minimum >= 40, `Touch tool was ${minimum}px`)
      }
      return { screenshots: [collapsed, expanded], mobile, reduced: mobile }
    })

    await check("M14", "Controlled serialization, hydration console and 1,000-block input latency", async () => {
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
        const sorted = raw.slice(warmup).sort((a,b) => a - b)
        samples.push({
          format, blocks: 1000, words: 10000, samples: measured, raw: raw.slice(warmup),
          p50: sorted[Math.ceil(0.5 * measured) - 1], p95: sorted[Math.ceil(0.95 * measured) - 1], max: sorted.at(-1),
        })
      }
      assert.deepEqual(errors, [])
      return { samples, budget: "Stage 1 proposes p95 under 50 ms on representative hardware. This headless run measures keydown to first rAF." }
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
      await verify("floating-toolbar", async () => {
        await select(0, 6)
        await pattern("floating-toolbar", "toolbar")
      })
      await configure()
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
        await command("Table", "Insert")
        assert.equal(await editable.getByRole("table").getByRole("columnheader").count(), 3)
        await editable.locator("th p").first().click()
        await click(staticTool("Table tools"))
        await pattern("table-menu", "menu")
      })
      await configure({ value: doc("Check routing") })
      await verify("task-checkbox", async () => {
        await editable.focus()
        await command("Task list", "Insert")
        const checkbox = editable.getByRole("checkbox", { name: "Check routing" })
        await checkbox.evaluate(el => window.kfRichTextProof.checkPattern(el, "checkbox"))
      })
      assert(Object.values(checks).every(check => check === "PASS"), JSON.stringify(checks, null, 2))
      return { checks, inlineListboxFindings }
    })
  } catch (error) {
    results.push({ id: "BOOT", name: "Open live fixture", status: "FAIL", error: normalizeError(error) })
    console.log(`${kind}/${target}${mobile ? "/390" : ""} FAIL BOOT ${normalizeError(error)}`)
  } finally {
    await ctx.close()
  }
  return { target, mobile, results, errors }
}

await mkdir(output, { recursive: true })
const matrix = []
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
    console.log(`${kind} ${status} ${message}`)
    continue
  }
  const groups = []
  try {
    for (const target of install ? ["installed"] : chosen) {
      groups.push(await suite(browser, kind, target))
      if (!install && kind === "chromium" && process.env.KF_EDITOR_DESKTOP_ONLY !== "1") {
        const desktop = new Set(only)
        if (!desktop.size) for (const name of ["M04", "M05", "M06", "M09", "M13", "M14", "ARIA"]) only.add(name)
        groups.push(await suite(browser, kind, target, true))
        only.clear()
        for (const name of desktop) only.add(name)
      }
    }
    matrix.push({ kind, version: browser.version(), groups })
  } finally { await browser.close() }
}
const evidence = path.join(output, `${browserKinds.join("-")}-${install ? "installed" : chosen.join("-")}-${[...only].join("-") || "all"}.json`)
await writeFile(evidence, JSON.stringify(matrix, null, 2) + "\n")
const allGroups = matrix.flatMap(browser => browser.groups ?? [])
const all = allGroups.flatMap(group => group.results)
const passed = all.filter(result => result.status === "PASS").length
const failed = all.filter(result => result.status === "FAIL").length
const unavailable = matrix.filter(browser => browser.status).length
const errors = allGroups.reduce((sum, group) => sum + group.errors.length, 0)
console.log(`${passed} passed · ${failed} failed · ${unavailable} browsers unavailable · ${errors} console/page errors. Evidence: ${evidence}`)
if (failed || errors || !all.length || matrix.some(browser => browser.kind === "chromium" && browser.status)) process.exitCode = 1
