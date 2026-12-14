import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import test from "node:test"
import ts from "typescript"
import { Editor, Mark, getSchema } from "@tiptap/core"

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

const { readJSON, writeJSON } = await import("@/components/core/rich-text-editor-model")
const { emptyDocument, assignStructuralIds, moveBlock, runEditorCommand, selectionMarks, selectionLink } = await import("@/components/core/rich-text-editor-commands")
const { acceptsImage } = await import("@/components/core/rich-text-editor-uploads")
const { editorQuery } = await import("@/components/core/rich-text-editor-engine")
const { editorExtensions } = await import("@/components/core/rich-text-editor-extensions")
const { activateTables } = await import("@/components/core/rich-text-editor-table")
const { richTextEditor } = await import("@/components/core/rich-text-editor")
hook.deregister()

const p = (...content) => ({ type: "paragraph", content })
const t = (text, ...marks) => ({ type: "text", text, ...(marks.length > 0 && { marks }) })
function setup(blocks, from = 1, to = from) {
  const editor = new Editor({ element: null, content: { type: "doc", content: [{ type: "paragraph" }] }, extensions: editorExtensions({}, true) })
  const doc = readJSON({ version: 1, type: "doc", blocks }, undefined, editor.schema)
  assert.ok(editor.commands.setContent(doc))
  assert.ok(editor.commands.setTextSelection({ from, to }))
  return editor
}
function dispatch(editor, action, insertOnly = false) {
  return editor.commands.command(props => {
    if (!runEditorCommand(action, props, {}, insertOnly)) {
      props.tr.setMeta("preventDispatch", true)
      return false
    }
    assignStructuralIds(props.tr)
    return true
  })
}
function command(editor, action) {
  assert.ok(dispatch(editor, action))
  return editor
}

test("M01 mixed marks complete the selection, toggle off, and preserve unrelated formatting", () => {
  const state = setup([p(t("Ready ", { type: "bold" }), t("to ship", { type: "italic" }))], 1, 14)
  assert.deepEqual(selectionMarks(state.state), { bold: "mixed", italic: "mixed" })
  const applied = command(state, { type: "mark", mark: "bold" })
  assert.deepEqual(selectionMarks(applied.state), { bold: true, italic: "mixed" })
  const removed = command(applied, { type: "mark", mark: "bold" })
  assert.deepEqual(selectionMarks(removed.state), { italic: "mixed" })
  assert.equal(removed.state.doc.textContent, "Ready to ship")
})

test("M01 inline code excludes incompatible marks and an explicit mark overrides code", () => {
  const state = setup([p(t("Ready", { type: "bold" }))], 1, 6)
  const code = command(state, { type: "mark", mark: "code" })
  assert.deepEqual(selectionMarks(code.state), { code: true })
  const italic = command(code, { type: "mark", mark: "italic" })
  assert.deepEqual(selectionMarks(italic.state), { italic: true })
})

test("M01 selecting the entire document formats text across blocks", () => {
  const editor = setup([p(t("Release")), p(t("Ready"))])
  assert.ok(editor.commands.selectAll())
  command(editor, { type: "mark", mark: "bold" })
  command(editor, { type: "mark", mark: "color", value: "blue" })
  assert.deepEqual(selectionMarks(editor.state), { bold: true, color: true })
  command(editor, { type: "mark", mark: "bold" })
  assert.deepEqual(selectionMarks(editor.state), { color: true })
})

test("M03 toggling formatting, link editing and clear format retain the document text", () => {
  const state = setup([p(t("Order history"))], 1, 14)
  const formatted = command(state, { type: "mark", mark: "color", value: "blue" })
  assert.equal(dispatch(formatted, { type: "mark", mark: "color", value: "url(https://example.com)" }), false)
  const linked = command(formatted, { type: "link", href: "https://example.com/orders" })
  assert.equal(selectionLink(linked.state).href, "https://example.com/orders")
  const aligned = command(linked, { type: "align", value: "center" })
  const clear = command(aligned, { type: "clearFormat" })
  assert.deepEqual(writeJSON(clear.state.doc).blocks, [p(t("Order history"))])
})

test("M04 image file metadata gates type and size before upload", () => {
  assert.ok(acceptsImage({ type: "image/png", size: 128 }))
  assert.ok(!acceptsImage({ type: "image/svg+xml", size: 128 }))
  assert.ok(!acceptsImage({ type: "image/webp", size: 128 }, 127))
  assert.ok(!acceptsImage({ type: "image/gif", size: 0 }))
  const state = setup([p()])
  assert.equal(dispatch(state, { type: "image", src: "https://example.com/image.png", alt: "" }), false)
  assert.equal(dispatch(state, { type: "image", src: "javascript:alert(1)", alt: "Package" }), false)
  const next = command(state, { type: "image", src: "https://example.com/image.png", alt: "", decorative: true })
  const [first] = writeJSON(next.state.doc).blocks
  assert.equal(first.type, "image")
  assert.equal(first.alt, "")
})

test("M05 tables stay rectangular with unique keys when rows and columns are inserted", () => {
  const state = setup([p()])
  const table = command(state, { type: "table", action: "insert", rows: 3, columns: 3 })
  activateTables(table, {})
  const column = command(table, { type: "table", action: "addColumnAfter" })
  const row = command(column, { type: "table", action: "addRowAfter" })
  const [block] = writeJSON(row.state.doc).blocks
  assert.equal(block.rows.length, 4)
  assert.deepEqual(block.rows.map((item) => item.cells.length), [4, 4, 4, 4])
  const ids = [block.id, ...block.rows.flatMap((item) => [item.id, ...item.cells.map((cell) => cell.id)])]
  assert.ok(ids.every(Boolean))
  assert.equal(new Set(ids).size, 21)
  assert.deepEqual(writeJSON(readJSON(writeJSON(row.state.doc))), writeJSON(row.state.doc))
})

test("M02 quoting a task wraps the list and unquoting retains its checked item", () => {
  const list = { type: "list", kind: "task", items: [{ id: "verified", checked: true, blocks: [p(t("Verify changes"))] }] }
  const state = setup([list], 3)
  const initialAnchor = state.state.selection.anchor
  const quoted = command(state, { type: "block", block: "quote" })
  assert.deepEqual(writeJSON(quoted.state.doc).blocks, [{ type: "quote", blocks: [list] }])
  const unquoted = command(quoted, { type: "block", block: "quote" })
  assert.deepEqual(writeJSON(unquoted.state.doc).blocks, [list])
  assert.equal(unquoted.state.selection.anchor, initialAnchor)
})

test("M06 inline suggestions require caret boundaries and exclude links, code, and ranges", () => {
  assert.deepEqual(editorQuery(setup([p(t("Hello @Min"))], 11).state, 3), {
    kind: "mention", query: "Min", from: 7, to: 11, revision: 3,
  })
  assert.equal(editorQuery(setup([p(t("person@host"))], 12).state, 0), null)
  assert.equal(editorQuery(setup([p(t("/table"))], 1, 7).state, 0), null)
  assert.equal(editorQuery(setup([p(t("/table", { type: "code" }))], 7).state, 0), null)
  assert.equal(editorQuery(setup([p(t("@Min", { type: "link", href: "https://example.com" }))], 4).state, 0), null)
  assert.equal(editorQuery(setup([p(t("/table"))], 7).state, 0).kind, "slash")
})

test("M12 inserting agent text and links preserves existing text unless a range was supplied", () => {
  const state = setup([p(t("Order", { type: "link", href: "https://example.com/order" }))], 6)
  assert.ok(dispatch(state, { type: "link", href: "https://example.com/tracking", text: " tracking" }, true))
  assert.equal(state.state.doc.textContent, "Order tracking")
  assert.equal(writeJSON(state.state.doc).blocks[0].content.length, 2)
  assert.ok(emptyDocument(setup([p()]).state.doc))
  assert.equal(emptyDocument(state.state.doc), false)
})

test("host marks survive versioned JSON through a configured Tiptap schema", () => {
  const lettermark = Mark.create({
    name: "lettermark",
    parseHTML: () => [{ tag: "span[data-lettermark]" }],
    renderHTML: () => ["span", { "data-lettermark": "" }, 0],
  })
  const schema = getSchema(editorExtensions({ extensions: [lettermark] }, true))
  const doc = schema.nodes.doc.create(null, schema.nodes.paragraph.create(null, schema.text("Release", [schema.marks.lettermark.create()])))
  const publicDoc = writeJSON(doc)
  assert.deepEqual(publicDoc.blocks[0].content[0].marks, [{ type: "extension", name: "lettermark" }])
  assert.deepEqual(readJSON(publicDoc, undefined, schema).toJSON(), doc.toJSON())
})

test("block moves preserve structure and a duplicated block gets fresh structural IDs", () => {
  const source = setup([p(t("Start")), {
    type: "list", kind: "task", items: [{ id: "verified", checked: true, blocks: [p(t("Verify"))] }],
  }, p(t("End"))])
  const state = source.state
  const second = state.doc.firstChild.nodeSize
  const reorder = state.tr
  assert.ok(moveBlock(reorder, "move", second, state.doc.content.size))
  const moved = state.apply(reorder)
  assert.equal(moved.doc.lastChild.firstChild.attrs.id, "verified")
  const copy = moved.tr
  const last = moved.doc.content.size - moved.doc.lastChild.nodeSize
  assert.ok(moveBlock(copy, "duplicate", last))
  assignStructuralIds(copy)
  assert.equal(copy.doc.child(2).firstChild.attrs.id, "verified")
  assert.notEqual(copy.doc.lastChild.firstChild.attrs.id, "verified")
})

test("followed editor options do not recursively measure an unchanged toolbar", async (t) => {
  let options = { id: "editor-tools", toolbar: ["bold", "italic"] }
  const instance = richTextEditor(options)
  t.after(() => instance.destroy())
  instance.follow(() => options)
  const globals = { ResizeObserver: globalThis.ResizeObserver, getComputedStyle: globalThis.getComputedStyle }
  t.after(() => {
    for (const [key, value] of Object.entries(globals)) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  }
  globalThis.getComputedStyle = () => ({ paddingLeft: "0", paddingRight: "0", getPropertyValue: () => "32" })
  const stop = instance.api.bindToolbar({
    ownerDocument: {}, clientWidth: 320, closest: () => null, querySelector: () => null, removeAttribute() {},
  })
  t.after(stop)
  await Promise.resolve()
  assert.deepEqual(instance.get().visibleTools.map(tool => tool.id), ["bold", "italic"])
  options = { ...options, toolbar: ["underline"] }
  instance.setOptions(options)
  assert.deepEqual(instance.get().visibleTools.map(tool => tool.id), ["underline"])
})
