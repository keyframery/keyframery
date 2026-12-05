import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import test from "node:test"
import ts from "typescript"

const sourceRoot = new URL("../../src/", import.meta.url)
const hook = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/components/core/")) return next(new URL(`${specifier.slice(2)}.ts`, sourceRoot).href, context)
    return next(specifier, context)
  },
  load(url, context, next) {
    if (!url.startsWith(sourceRoot.href) || !url.endsWith(".ts")) return next(url, context)
    return {
      format: "module",
      shortCircuit: true,
      source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      }).outputText,
    }
  },
})

const {
  documentCounts, documentExcerpt, documentText, emptyDocument,
  ensureDocumentIds, maxDocumentLength, newStructuralId, readJSON, rectangularTables, safeImage, safeLink, writeHTML, writeJSON, writePreviewHTML,
} = await import("@/components/core/rich-text-editor-model")
const { readMarkdown, writeMarkdown } = await import("@/components/core/rich-text-editor-markdown")
const { defaultEditorSchema } = await import("@/components/core/rich-text-editor-extensions")
const { loadCodeLanguage } = await import("@/components/core/rich-text-editor-highlight")
hook.deregister()
const editorSchema = defaultEditorSchema()
const text = (value, marks) => ({ type: "text", text: value, ...(marks && { marks }) })
const paragraph = (...content) => ({ type: "paragraph", content })
const document = (...blocks) => ({ version: 1, type: "doc", blocks })
const cell = (id, header, label) => ({ id, header, blocks: [paragraph(text(label))] })
const table = {
  type: "table", id: "table-a",
  rows: [
    { id: "row-a", cells: [cell("cell-a", true, "Window"), cell("cell-b", true, "Owner")] },
    { id: "row-b", cells: [cell("cell-c", false, "Friday"), cell("cell-d", false, "Morgan")] },
  ],
}
const task = { type: "list", kind: "task", items: [{ id: "task-a", checked: true, blocks: [paragraph(text("On track"))] }] }
const image = { type: "image", id: "image-a", src: "https://example.com/receipt.png", alt: 'Box "A" & label' }

test("valid public JSON round-trips every document block and inline atom", () => {
  const input = document(
    { type: "heading", level: 6, dir: "rtl", align: "end", content: [text("Release note", [{ type: "bold" }, { type: "italic" }])] },
    paragraph(text("Hi "), { type: "mention", id: "morgan", label: "Morgan" }, { type: "hardBreak" }, text("Ready")),
    { type: "quote", blocks: [paragraph(text("Access confirmed"))] },
    { type: "codeBlock", language: "json", text: '{"ready":true}' },
    { type: "rule" },
    { type: "list", kind: "ordered", start: 3, items: [{ id: "list-a", blocks: [paragraph(text("Pack")), task] }] },
    image,
    table,
  )
  assert.deepEqual(writeJSON(readJSON(input)), input)
})

test("valid named styles and safe links retain public attributes", () => {
  const input = document(paragraph(text("Delivery", [
    { type: "underline" }, { type: "strike" }, { type: "subscript" },
    { type: "link", href: "mailto:orders@example.com", title: "Order support" },
    { type: "color", value: "blue" }, { type: "highlight", value: "yellow" }, { type: "font", value: "serif" }, { type: "size", value: "large" },
  ])))
  assert.deepEqual(writeJSON(readJSON(input)), input)
  assert.deepEqual(writeJSON(readJSON(document())), emptyDocument)
})

test("invalid versions, children, fields, and incompatible marks are rejected atomically", () => {
  for (const input of [
    { ...emptyDocument, version: 2 },
    document({ type: "heading", level: 8, content: [] }),
    document(paragraph({ type: "image", src: "https://example.com/p.png" })),
    document(paragraph(text("x", [{ type: "color", value: "raw-color" }]))),
    document(paragraph(text("x", [{ type: "code" }, { type: "bold" }]))),
    document(paragraph(text("x", [{ type: "subscript" }, { type: "superscript" }]))),
    document({ type: "list", kind: "bullet", items: [{ id: "item-a", checked: true, blocks: [] }] }),
    document({ ...table, rows: [table.rows[0], { ...table.rows[1], cells: [table.rows[1].cells[0]] }] }),
    document(image, image),
    document(paragraph(text("x".repeat(maxDocumentLength + 1)))),
  ]) {
    assert.throws(() => readJSON(input), RangeError)
  }
  let cyclic = { type: "quote", blocks: [] }
  cyclic.blocks.push(cyclic)
  assert.throws(() => readJSON(document(cyclic)), RangeError)
})

test("URL policy permits only validated schemes, explicit relative bases and permitted origins", () => {
  assert.equal(safeLink("http://example.com/orders/3"), "http://example.com/orders/3")
  assert.equal(safeLink("tel:+12025550101"), "tel:+12025550101")
  assert.equal(safeLink("/status"), null)
  assert.equal(safeLink("/status", { base: "https://example.com/home" }), "https://example.com/status")
  assert.equal(safeImage("/receipt.png", { base: "https://example.com/home", origins: ["https://example.com"] }), "https://example.com/receipt.png")
  for (const value of ["data:image/png,x", "blob:https://example.com/image", "//example.com/image", "https://user@example.com/image", "http://example.com/image", "https://example.com/icon.SVG", "https://example.com/file%2Ehtml"]) {
    assert.equal(safeImage(value, { base: "https://example.com" }), null)
  }
  assert.equal(safeLink("https://example.net/", { origins: ["https://example.com"] }), null)
  assert.equal(safeLink("http://example.com", { schemes: ["https"] }), null)
  assert.equal(safeLink("mailto:person@example.com?body=%0D%0ATo:owner"), null)
  assert.equal(safeLink("javascript:alert(1)"), null)
})

test("server HTML projection escapes text and attributes and preserves semantic nested content", () => {
  const model = readJSON(document(
    paragraph(text("<invoice> & receipt", [{ type: "link", href: "https://example.com/", title: '"Receipt" & order' }])),
    { type: "codeBlock", language: "xml", text: "<invoice>" },
    image, task, table,
  ))
  const html = writeHTML(model)
  assert.match(html, /<a href="https:\/\/example\.com\/" title="&quot;Receipt&quot; &amp; order" rel="noreferrer noopener">&lt;invoice&gt; &amp; receipt<\/a>/)
  assert.match(html, /<pre data-rte-language="xml"><code>&lt;invoice&gt;<\/code><\/pre>/)
  assert.match(html, /<img src="https:\/\/example\.com\/receipt\.png" alt="Box &quot;A&quot; &amp; label"/)
  assert.match(html, /<th data-rte-id="cell-a" scope="col"><p data-rte-whitespace="">Window<\/p><\/th>/)
  assert.match(html, /<ul data-rte-task-list=""><li [^>]*data-rte-checked="true"[^>]*><p data-rte-whitespace="">On track<\/p>/)
  assert.equal(html, writeHTML(model))
})

test("structural IDs are unique while existing nodes keep IDs", () => {
  const a = newStructuralId()
  assert.notEqual(a, newStructuralId())
  const item = editorSchema.nodes.taskItem.createAndFill({ id: a })
  const list = editorSchema.nodes.taskList.create(null, [item, item])
  const doc = editorSchema.nodes.doc.create(null, list)
  const result = ensureDocumentIds(doc)
  assert.equal(result.firstChild.firstChild.attrs.id, a)
  assert.notEqual(result.firstChild.lastChild.attrs.id, a)
  assert.equal(result.firstChild.lastChild.attrs.checked, false)
  assert.equal(ensureDocumentIds(result), result)
})

test("ragged parsed tables receive semantic empty cells", () => {
  const header = editorSchema.nodes.tableHeader.createAndFill()
  const row = editorSchema.nodes.tableRow
  const doc = editorSchema.nodes.doc.create(null, editorSchema.nodes.table.create(null, [
    row.create(null, [header, header]), row.create(null, editorSchema.nodes.tableCell.createAndFill()),
  ]))
  const fixed = rectangularTables(doc)
  assert.equal(fixed.firstChild.lastChild.childCount, 2)
  assert.equal(fixed.firstChild.lastChild.lastChild.type, editorSchema.nodes.tableCell)
  assert.equal(rectangularTables(fixed), fixed)
})

test("persisted tables reject colliding spans even when occupied row widths agree", () => {
  const blocks = document({
    type: "table", id: "table-spans", rows: [
      { id: "first-row", cells: [
        cell("first-cell", false, "A"), { ...cell("tall-cell", false, "B"), rowspan: 2 }, cell("last-cell", false, "C"),
      ] },
      { id: "second-row", cells: [{ ...cell("wide-cell", false, "D"), colspan: 2 }] },
    ],
  })
  assert.throws(() => readJSON(blocks), RangeError)
})

test("counts and excerpts operate on visible Unicode graphemes and words", () => {
  const doc = readJSON(document(paragraph(text("Hi "), { type: "mention", id: "m", label: "Mina" }, { type: "hardBreak" }, text("e\u0301 👩‍💻")), image, paragraph(text("End"))))
  assert.equal(documentText(doc), "Hi @Mina\né 👩‍💻\nEnd")
  assert.deepEqual(documentCounts(doc, "en"), { characterCount: 16, wordCount: 4 })
  assert.deepEqual(documentCounts(doc, "bad_locale"), { characterCount: 16, wordCount: 4 })
  assert.equal(documentExcerpt(doc, "en", 12), "Hi @Mina\né 👩‍💻")
})

test("Markdown round-trips CommonMark, a GFM task list, strike and a table", () => {
  const markdown = "# Release\n\n- [x] **Packed**\n- [ ] ~~Sent~~\n\n| Day | Owner |\n| --- | --- |\n| Friday | Morgan |\n\n```js\nconst ready = true;\n```"
  const doc = readMarkdown(markdown)
  const blocks = writeJSON(doc).blocks
  assert.equal(blocks[1].kind, "task")
  assert.deepEqual(blocks[1].items.map((item) => item.checked), [true, false])
  assert.equal(blocks[1].items[1].blocks[0].content[0].marks[0].type, "strike")
  assert.equal(blocks[2].rows[0].cells[0].header, true)
  assert.equal(blocks[3].language, "js")
  const { content, losses } = writeMarkdown(doc)
  assert.deepEqual(losses, [])
  assert.equal(writeMarkdown(readMarkdown(content)).content, content)
})

test("Markdown preserves supported relative destinations and blocks raw HTML and unsafe URLs", () => {
  const doc = readMarkdown(
    '[safe](/order) [text](javascript:alert(1)) ![warning](data:image/png;base64,eA==) <script>never</script>\n\n![label](/receipt.png "Receipt")',
    { linkPolicy: { base: "https://example.com" }, imagePolicy: { base: "https://example.com" } },
  )
  const html = writeHTML(doc)
  assert.match(html, /href="https:\/\/example\.com\/order"/)
  assert.match(html, /&lt;script&gt;never&lt;\/script&gt;/)
  assert.match(html, /<img src="https:\/\/example\.com\/receipt\.png" alt="label" title="Receipt"/)
  assert.doesNotMatch(html, /href="javascript:|src="data:/)
  assert.match(documentText(doc), /safe text warning/)
})

test("Markdown reports losses and leaves the visible document text", () => {
  const doc = readJSON(document(
    { ...paragraph(text("Quiet", [{ type: "underline" }]), { type: "mention", id: "m", label: "Mina" }), align: "center" },
    { ...table, rows: [{ ...table.rows[0], cells: table.rows[0].cells.map((cell) => ({ ...cell, header: false })) }] },
  ))
  const { content, losses } = writeMarkdown(doc)
  assert.match(content, /Quiet@Mina/)
  assert.deepEqual(losses.sort(), ["block-style", "inline-style", "mention", "table-structure"])
})

test("Markdown conversion keeps adjacent image text, mixed tasks and ordered list starts", () => {
  const doc = readMarkdown("Before ![Label](https://example.com/img.png) after.\n\n- [x] Packed\n- Confirm receipt\n- [ ] Send\n\n4. Track")
  const blocks = writeJSON(doc).blocks
  assert.equal(blocks[0].content[0].text, "Before ")
  assert.equal(blocks[1].alt, "Label")
  assert.equal(blocks[2].content[0].text, " after.")
  assert.deepEqual(blocks.slice(3).map((block) => block.kind), ["task", "bullet", "task", "ordered"])
  assert.equal(blocks.at(-1).start, 4)
})

test("Markdown fenced code retains a literal trailing newline", () => {
  const doc = readJSON(document({ type: "codeBlock", language: "js", text: "return ready;\n" }))
  assert.equal(writeJSON(readMarkdown(writeMarkdown(doc).content)).blocks[0].text, "return ready;\n")
})

test("code renders as literal text before the docs themes load", async () => {
  const doc = readJSON(document({ type: "codeBlock", language: "js", text: 'const label = "<receipt>";\n' }))
  assert.match(writePreviewHTML(doc), /<code>const label/)
  assert.match(writePreviewHTML(doc), /&lt;receipt&gt;/)
  assert.match(writePreviewHTML(doc), /\n<\/code>/)
  assert.doesNotMatch(writeHTML(doc), /data-rte-code-token/)
  const highlight = await loadCodeLanguage("js")
  const tokens = highlight('const label = "<receipt>";\n')
  assert.deepEqual(tokens[0], { from: 0, to: 5, style: "--rte-code-light:#A0111F;--rte-code-dark:#FF9492" })
  const unsupported = readJSON(document({ type: "codeBlock", language: "constructor", text: "<receipt>" }))
  assert.equal(writePreviewHTML(unsupported), writeHTML(unsupported))
})

test("v2 markup and metadata round-trip without changing the versioned document format", () => {
  const merged = {
    ...table,
    rows: [{
      id: "merged-row",
      cells: [{ ...cell("merged-cell", true, "Owner"), colspan: 2, colwidth: [124, 140] }],
    }, table.rows[1]],
  }
  const input = document(
    { type: "details", open: true, summary: [text("Implementation")], blocks: [paragraph(text("Ship on Friday"))] },
    { type: "callout", kind: "warning", blocks: [paragraph(text("Check the migration first"))] },
    { ...image, width: 350, height: 200, align: "center" },
    merged,
  )
  const node = readJSON(input)
  assert.deepEqual(writeJSON(node), input)
  assert.match(writeHTML(node), /<details open="">/)
  assert.match(writeHTML(node), /<aside data-rte-callout="warning">/)
  assert.match(writeHTML(node), /colspan="2" data-colwidth="124,140"/)
})
