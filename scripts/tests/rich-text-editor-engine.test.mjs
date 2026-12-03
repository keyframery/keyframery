import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire, registerHooks } from "node:module"
import test from "node:test"
import ts from "typescript"
import { EditorState, TextSelection } from "prosemirror-state"

const require = createRequire(import.meta.url)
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

const { editorSchema, readJSON, writeJSON } = await import("@/components/core/rich-text-editor-model")
const { emptyDocument, ensureStructuralIds, resolveCommand, selectionMarks, selectionLink } = await import("@/components/core/rich-text-editor-commands")
const { acceptsImage } = await import("@/components/core/rich-text-editor-uploads")
const { editorQuery } = await import("@/components/core/rich-text-editor-engine")
hook.deregister()

const p = (...content) => ({ type: "paragraph", content })
const t = (text, ...marks) => ({ type: "text", text, ...(marks.length > 0 && { marks }) })
function setup(blocks, from = 1, to = from) {
  const doc = readJSON({ version: 1, type: "doc", blocks })
  return EditorState.create({ schema: editorSchema, doc, selection: TextSelection.create(doc, from, to) })
}
function command(state, action) {
  let result
  const run = resolveCommand(action)
  assert.ok(run?.(state, (tr) => { result = state.apply(ensureStructuralIds(tr)) }))
  return result
}

test("M01 mixed marks complete the selection, toggle off, and preserve unrelated formatting", () => {
  const state = setup([p(t("Ready ", { type: "bold" }), t("to ship", { type: "italic" }))], 1, 14)
  assert.deepEqual(selectionMarks(state), { bold: "mixed", italic: "mixed" })
  const applied = command(state, { type: "mark", mark: "bold" })
  assert.deepEqual(selectionMarks(applied), { bold: true, italic: "mixed" })
  const removed = command(applied, { type: "mark", mark: "bold" })
  assert.deepEqual(selectionMarks(removed), { italic: "mixed" })
  assert.equal(removed.doc.textContent, "Ready to ship")
})

test("M01 inline code excludes incompatible marks and an explicit mark overrides code", () => {
  const state = setup([p(t("Ready", { type: "bold" }))], 1, 6)
  const code = command(state, { type: "mark", mark: "code" })
  assert.deepEqual(selectionMarks(code), { code: true })
  const italic = command(code, { type: "mark", mark: "italic" })
  assert.deepEqual(selectionMarks(italic), { italic: true })
})

test("M03 toggling formatting, link editing and clear format retain the document text", () => {
  const state = setup([p(t("Order history"))], 1, 14)
  const formatted = command(state, { type: "mark", mark: "color", value: "blue" })
  assert.equal(resolveCommand({ type: "mark", mark: "color", value: "url(https://example.com)" })(formatted), false)
  const linked = command(formatted, { type: "link", href: "https://example.com/orders" })
  assert.equal(selectionLink(linked).href, "https://example.com/orders")
  const aligned = command(linked, { type: "align", value: "center" })
  const clear = command(aligned, { type: "clearFormat" })
  assert.deepEqual(writeJSON(clear.doc).blocks, [p(t("Order history"))])
})

test("M04 image file metadata gates type and size before upload", () => {
  assert.ok(acceptsImage({ type: "image/png", size: 128 }))
  assert.ok(!acceptsImage({ type: "image/svg+xml", size: 128 }))
  assert.ok(!acceptsImage({ type: "image/webp", size: 128 }, 127))
  assert.ok(!acceptsImage({ type: "image/gif", size: 0 }))
  const state = setup([p()])
  assert.equal(resolveCommand({ type: "image", src: "https://example.com/image.png", alt: "" }), undefined)
  assert.equal(resolveCommand({ type: "image", src: "javascript:alert(1)", alt: "Package" }), undefined)
  const next = command(state, { type: "image", src: "https://example.com/image.png", alt: "", decorative: true })
  const [first] = writeJSON(next.doc).blocks
  assert.equal(first.type, "image")
  assert.equal(first.alt, "")
})

test("M05 tables stay rectangular with unique keys when rows and columns are inserted", () => {
  const state = setup([p()])
  const table = command(state, { type: "table", action: "insert", rows: 3, columns: 3 })
  const column = command(table, { type: "table", action: "addColumnAfter" })
  const row = command(column, { type: "table", action: "addRowAfter" })
  const [block] = writeJSON(row.doc).blocks
  assert.equal(block.rows.length, 4)
  assert.deepEqual(block.rows.map((item) => item.cells.length), [4, 4, 4, 4])
  const ids = [block.id, ...block.rows.flatMap((item) => [item.id, ...item.cells.map((cell) => cell.id)])]
  assert.ok(ids.every(Boolean))
  assert.equal(new Set(ids).size, 21)
  assert.deepEqual(writeJSON(readJSON(writeJSON(row.doc))), writeJSON(row.doc))
})

test("M02 quoting a task wraps the list and unquoting retains its checked item", () => {
  const list = { type: "list", kind: "task", items: [{ id: "verified", checked: true, blocks: [p(t("Verify changes"))] }] }
  const state = setup([list], 3)
  const quoted = command(state, { type: "block", block: "quote" })
  assert.deepEqual(writeJSON(quoted.doc).blocks, [{ type: "quote", blocks: [list] }])
  const unquoted = command(quoted, { type: "block", block: "quote" })
  assert.deepEqual(writeJSON(unquoted.doc).blocks, [list])
  assert.equal(unquoted.selection.anchor, state.selection.anchor)
})

test("M06 inline suggestions require caret boundaries and exclude links, code, and ranges", () => {
  assert.deepEqual(editorQuery(setup([p(t("Hello @Min"))], 11), 3), {
    kind: "mention", query: "Min", from: 7, to: 11, revision: 3,
  })
  assert.equal(editorQuery(setup([p(t("person@host"))], 12), 0), null)
  assert.equal(editorQuery(setup([p(t("/table"))], 1, 7), 0), null)
  assert.equal(editorQuery(setup([p(t("/table", { type: "code" }))], 7), 0), null)
  assert.equal(editorQuery(setup([p(t("@Min", { type: "link", href: "https://example.com" }))], 4), 0), null)
  assert.equal(editorQuery(setup([p(t("/table"))], 7), 0).kind, "slash")
})

test("M12 inserting agent text and links preserves existing text unless a range was supplied", () => {
  const state = setup([p(t("Order", { type: "link", href: "https://example.com/order" }))], 6)
  const appendLink = resolveCommand({ type: "link", href: "https://example.com/tracking", text: " tracking" }, {}, true)
  let next
  assert.ok(appendLink(state, (tr) => { next = state.apply(tr) }))
  assert.equal(next.doc.textContent, "Order tracking")
  assert.equal(writeJSON(next.doc).blocks[0].content.length, 2)
  assert.ok(emptyDocument(setup([p()]).doc))
  assert.equal(emptyDocument(next.doc), false)
})
