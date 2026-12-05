import type { CommandProps } from "@tiptap/core"
import { Fragment, Slice, type MarkType, type Node as PMNode } from "@tiptap/pm/model"
import { NodeSelection, Selection, type EditorState, type Transaction } from "@tiptap/pm/state"
import { detailsNode } from "$lib/components/keyframery/core/rich-text-editor-extensions-core"
import {
  ensureDocumentIds, newStructuralId, preset, publicMarkTypes, safeImage, safeLink, validDimensions, validLanguage,
  type EditorPolicies, type HeadingLevel, type Mark,
} from "$lib/components/keyframery/core/rich-text-editor-model-core"

export type EditorCommand =
  | { type: "mark"; mark: Mark["type"]; value?: string }
  | { type: "block"; block: "paragraph" | "heading" | "quote" | "codeBlock" | "bulletList" | "orderedList" | "taskList" | "details" | "callout" | "warning" | "success"; level?: number; language?: string }
  | { type: "setCodeLanguage"; language: string }
  | { type: "align"; value: "start" | "center" | "end" | "justify" }
  | { type: "direction"; value: "ltr" | "rtl" | "auto" }
  | { type: "link"; href: string; text?: string; title?: string }
  | { type: "image"; src: string; alt: string; decorative?: boolean; title?: string }
  | { type: "imageSettings"; src?: string; alt?: string; decorative?: boolean; width?: number; height?: number; align?: "start" | "center" | "end" }
  | { type: "mention"; id: string; label: string }
  | { type: "insertText"; text: string }
  | { type: "table"; action: "insert" | "addRowBefore" | "addRowAfter" | "deleteRow" | "addColumnBefore" | "addColumnAfter" | "deleteColumn" | "toggleHeader" | "deleteTable" | "mergeCells" | "splitCell"; rows?: number; columns?: number }
  | { type: "clearFormat" | "unlink" | "removeImage" | "undo" | "redo" | "indent" | "outdent" | "hardBreak" | "rule" | "clear" }

export type MarkState = boolean | "mixed"

function markRange(state: EditorState, type: MarkType | undefined) {
  const { $head, empty } = state.selection
  if (!type || !empty || !$head.parent.inlineContent) return null
  const block = $head.parent
  const after = block.childAfter($head.parentOffset)
  const before = block.childBefore($head.parentOffset)
  const child = (after.node && type.isInSet(after.node.marks)) ? after : before
  const mark = child.node && type.isInSet(child.node.marks)
  if (!mark) return null
  let left = child.index
  let right = child.index + 1
  let from = $head.start() + child.offset
  let to = from + child.node!.nodeSize
  while (left > 0 && mark.isInSet(block.child(left - 1).marks)) from -= block.child(--left).nodeSize
  while (right < block.childCount && mark.isInSet(block.child(right).marks)) to += block.child(right++).nodeSize
  return { from, to, mark }
}

export function selectionLink(state: EditorState) {
  const type = state.schema.marks.link
  const inside = markRange(state, type)?.mark
  const mark = inside ?? type?.isInSet(state.selection.$from.nodeAfter?.marks ?? [])
  return mark ? { href: String(mark.attrs.href), title: mark.attrs.title as string | undefined } : null
}

export function selectionImage(state: EditorState) {
  if (!(state.selection instanceof NodeSelection) || state.selection.node.type.name !== "image") return null
  const { src, alt, title, width, height, align } = state.selection.node.attrs
  return {
    src: String(src), alt: String(alt ?? ""), title: title as string | undefined,
    width: width == null ? undefined : Number(width), height: height == null ? undefined : Number(height),
    align: align as "start" | "center" | "end" | undefined,
  }
}

export function selectionMarks(state: EditorState): Partial<Record<Mark["type"], MarkState>> {
  const { empty, $from, from, to } = state.selection
  const active: Partial<Record<Mark["type"], MarkState>> = {}
  if (empty) {
    for (const mark of state.storedMarks ?? $from.marks()) for (const key of publicMarkTypes(mark)) active[key] = true
    return active
  }
  const seen = new Map<Mark["type"], number>()
  let textNodes = 0
  state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText) return
    textNodes++
    for (const mark of node.marks) for (const key of publicMarkTypes(mark)) seen.set(key, (seen.get(key) ?? 0) + 1)
  })
  for (const [type, amount] of seen) active[type] = amount === textNodes || "mixed"
  return active
}

export function emptyDocument(doc: PMNode) {
  const first = doc.firstChild
  return doc.childCount === 1 && first?.type.name === "paragraph" && first.childCount === 0
}

function editLink(command: Extract<EditorCommand, { type: "link" }> | { type: "unlink" }, props: CommandProps, policy: EditorPolicies, insertOnly: boolean) {
  const { state, tr } = props
  const type = state.schema.marks.link
  if (!type || state.selection.$from.parent.type.spec.code) return false
  const existing = insertOnly ? null : markRange(state, type)
  const { from, to } = existing ?? state.selection
  if (command.type === "unlink") {
    if (from === to) return false
    tr.removeMark(from, to, type).removeStoredMark(type)
    return true
  }
  const href = safeLink(command.href, policy.linkPolicy)
  if (!href || (command.title !== undefined && (typeof command.title !== "string" || command.title.length > 500))) return false
  const text = command.text
  if (text !== undefined && (typeof text !== "string" || !text.trim() || text.length > 10_000 || /[\r\n]/.test(text))) return false
  const mark = type.create({ href, title: command.title ?? null })
  if (text !== undefined) tr.replaceWith(from, to, state.schema.text(text, [mark]))
  else if (from !== to) {
    if (state.schema.marks.code) tr.removeMark(from, to, state.schema.marks.code)
    tr.addMark(from, to, mark)
  } else return false
  tr.setMeta("preventAutolink", true)
  return true
}

function markCommand(mark: Mark["type"], value: string | undefined, { state, tr, commands }: CommandProps) {
  const { empty, $from } = tr.selection
  if (mark === "link" || mark === "extension" || (empty && (!$from.parent.inlineContent || $from.parent.type.spec.code))) return false
  const styles = ["color", "highlight", "font", "size"] as const
  const style = styles.find(type => type === mark)
  if (style) {
    const token = preset(style, value)
    if (!token) return false
    if (state.schema.marks.code) tr.removeMark(tr.selection.from, tr.selection.to, state.schema.marks.code).removeStoredMark(state.schema.marks.code)
    // Refresh Tiptap's chainable state after removing the conflicting mark.
    void state.tr
    switch (style) {
      case "color": return commands.setColor(token)
      case "highlight": return commands.toggleHighlight({ color: token })
      case "font": return commands.setFontFamily(token)
      case "size": return commands.setFontSize(token)
    }
  }
  if (!state.schema.marks[mark]) return false
  if (mark !== "code" && state.schema.marks.code) {
    tr.removeMark(tr.selection.from, tr.selection.to, state.schema.marks.code).removeStoredMark(state.schema.marks.code)
    void state.tr
  }
  // Tiptap's toggle treats a partially marked range as active. The toolbar
  // uses a tri-state range, so finish applying a mixed mark on the first press.
  return selectionMarks(state)[mark] === true ? commands.unsetMark(mark) : commands.setMark(mark)
}

function blockCommand(command: Extract<EditorCommand, { type: "block" }>, props: CommandProps, summary: string) {
  const { state, commands, editor, tr } = props
  switch (command.block) {
    case "paragraph": return commands.setParagraph()
    case "heading": {
      const level = command.level ?? 1
      return Number.isInteger(level) && level >= 1 && level <= 6 && commands.setHeading({ level: level as HeadingLevel })
    }
    case "quote": {
      const { $from, $to } = tr.selection
      const quote = $from.blockRange($to, parent => parent.type.name === "blockquote")
      if (quote && quote.depth > 0) {
        const depth = quote.depth - 1
        const index = $from.index(depth)
        const content = state.doc.slice(quote.start, quote.end).content
        if (!$from.node(depth).canReplace(index, index + 1, content)) return commands.toggleBlockquote()
        tr.lift(quote, depth)
        return true
      }
      const list = new Set(["listItem", "taskItem", "bulletList", "orderedList", "taskList"])
      const range = $from.blockRange($to, parent => !list.has(parent.type.name))
      const blockquote = state.schema.nodes.blockquote
      if (!range || !blockquote || !range.parent.canReplaceWith(range.startIndex, range.endIndex, blockquote)) return false
      tr.wrap(range, [{ type: blockquote }])
      return true
    }
    case "codeBlock": {
      const language = validLanguage(command.language)
      if (command.language !== undefined && !language) return false
      return commands.setCodeBlock(language ? { language } : undefined)
    }
    case "bulletList": return commands.toggleBulletList()
    case "orderedList": return commands.toggleOrderedList()
    case "taskList": return commands.toggleTaskList()
    case "details": {
      if (editor.isActive("details")) return commands.unsetDetails()
      const details = detailsNode(summary)
      const range = tr.selection.$from.blockRange(tr.selection.$to)
      if (!range || emptyDocument(state.doc)) return commands.insertContent(details)
      details.content[1].content = tr.doc.slice(range.start, range.end).content.toJSON() ?? [{ type: "paragraph" }]
      return commands.insertContentAt({ from: range.start, to: range.end }, details)
    }
    case "callout":
    case "warning":
    case "success": {
      const kind = command.block === "callout" ? "note" : command.block
      return editor.isActive("callout") ? commands.updateAttributes("callout", { kind }) : commands.wrapIn("callout", { kind })
    }
  }
}

export function runEditorCommand(command: EditorCommand, props: CommandProps, policy: EditorPolicies & { labels?: Readonly<Record<string, string>> } = {}, insertOnly = false): boolean {
  const { commands, state, editor } = props
  const tr = state.tr
  switch (command.type) {
    case "mark": return markCommand(command.mark, command.value, props)
    case "block": return blockCommand(command, props, policy.labels?.["details-summary"] ?? "Details")
    case "setCodeLanguage":
      return (command.language === "plaintext" || !!validLanguage(command.language)) &&
        commands.updateAttributes("codeBlock", { language: command.language === "plaintext" ? null : command.language })
    case "clearFormat":
      commands.unsetAllMarks()
      commands.resetAttributes("paragraph", ["textAlign", "dir"])
      commands.resetAttributes("heading", ["textAlign", "dir"])
      return true
    case "align": return ["start", "center", "end", "justify"].includes(command.value) && commands.setTextAlign(command.value)
    case "direction": {
      if (!["ltr", "rtl", "auto"].includes(command.value)) return false
      const { from, to } = tr.selection
      tr.doc.nodesBetween(from, to, (node, position) => {
        if (node.type.name === "paragraph" || node.type.name === "heading") tr.setNodeAttribute(position, "dir", command.value)
      })
      if (from === to && tr.selection.$from.depth > 0) {
        const { $from } = tr.selection
        if (["paragraph", "heading"].includes($from.parent.type.name)) tr.setNodeAttribute($from.before(), "dir", command.value)
      }
      return true
    }
    case "link": return editLink(command, props, policy, insertOnly)
    case "unlink": return editLink({ type: "unlink" }, props, policy, insertOnly)
    case "image": {
      const src = safeImage(command.src, policy.imagePolicy)
      if (!src || typeof command.alt !== "string" || (!command.alt.trim() && !command.decorative) || command.alt.length > 500) return false
      if (command.title !== undefined && (typeof command.title !== "string" || command.title.length > 500)) return false
      const attrs = { src, alt: command.decorative ? "" : command.alt.trim(), title: command.title ?? null }
      if (selectionImage(state)) return commands.updateAttributes("image", attrs)
      return commands.insertContent({ type: "image", attrs: { ...attrs, id: newStructuralId() } })
    }
    case "imageSettings": {
      const image = selectionImage(state)
      if (!image || !validDimensions(command.width) || !validDimensions(command.height)
        || (command.align !== undefined && !["start", "center", "end"].includes(command.align))
        || (command.alt !== undefined && (typeof command.alt !== "string" || command.alt.length > 500 || (!command.alt.trim() && !command.decorative)))) return false
      const src = command.src === undefined ? undefined : safeImage(command.src, policy.imagePolicy)
      if (src === null) return false
      return commands.updateAttributes("image", {
        ...(src !== undefined && { src }),
        ...(command.alt !== undefined && { alt: command.decorative ? "" : command.alt.trim() }),
        ...(command.width !== undefined && { width: command.width }),
        ...(command.height !== undefined && { height: command.height }),
        ...(command.align !== undefined && { align: command.align }),
      })
    }
    case "removeImage": return !!selectionImage(state) && commands.deleteSelection()
    case "mention":
      if (typeof command.id !== "string" || !/^[\p{L}\p{N}_.:@-]{1,120}$/u.test(command.id) ||
        typeof command.label !== "string" || !command.label.trim() || command.label.length > 200) return false
      return commands.insertContent([
        { type: "mention", attrs: { id: command.id, label: command.label.trim().replace(/^@/, "") } },
        { type: "text", text: " " },
      ])
    case "insertText": {
      if (typeof command.text !== "string" || !command.text.length || command.text.length > 100_000) return false
      const text = command.text.replace(/\r\n?/g, "\n")
      if (tr.selection.$from.parent.type.spec.code || !text.includes("\n")) tr.insertText(text)
      else {
        const { paragraph } = state.schema.nodes
        if (!paragraph) return false
        const paragraphs = text.split("\n").map(line => paragraph.create(null, line ? state.schema.text(line) : undefined))
        tr.replaceSelection(Slice.maxOpen(Fragment.fromArray(paragraphs)))
      }
      return true
    }
    case "table": {
      const { rows = 3, columns: cols = 3, action } = command
      if (action === "insert") {
        if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows * cols > 1000) return false
        return commands.insertTable({ rows, cols, withHeaderRow: true })
      }
      if (action === "toggleHeader") return commands.toggleHeaderRow()
      const actions = ["addRowBefore", "addRowAfter", "deleteRow", "addColumnBefore", "addColumnAfter", "deleteColumn", "deleteTable", "mergeCells", "splitCell"] as const
      return actions.includes(action) && commands[action]()
    }
    case "rule": return commands.setHorizontalRule()
    case "hardBreak": return commands.setHardBreak()
    case "indent": return commands.sinkListItem(editor.isActive("taskItem") ? "taskItem" : "listItem")
    case "outdent": return commands.liftListItem(editor.isActive("taskItem") ? "taskItem" : "listItem")
    case "undo": return commands.undoInputRule() || commands.undo()
    case "redo": return commands.redo()
    case "clear": return !emptyDocument(state.doc) && commands.clearContent()
  }
}

export function assignStructuralIds(tr: Transaction) {
  const normalized = ensureDocumentIds(tr.doc)
  if (normalized === tr.doc) return tr
  normalized.descendants((node, pos) => {
    if (node.attrs.id && tr.doc.nodeAt(pos)?.attrs.id !== node.attrs.id) tr.setNodeAttribute(pos, "id", node.attrs.id)
  })
  return tr
}

export function moveBlock(tr: Transaction, action: "duplicate" | "delete" | "up" | "down" | "move", position: number, target?: number) {
  const { doc } = tr
  const $from = doc.resolve(position)
  const node = $from.depth === 0 && $from.nodeAfter
  if (!node) return false
  const index = $from.index()
  if (action === "delete") {
    tr.delete(position, position + node.nodeSize)
    return true
  }
  if (action === "duplicate") {
    tr.insert(position + node.nodeSize, node)
    return true
  }
  const before = index > 0 ? position - doc.child(index - 1).nodeSize : undefined
  const after = index + 1 < doc.childCount ? position + node.nodeSize + doc.child(index + 1).nodeSize : undefined
  const to = action === "up" ? before : action === "down" ? after : target
  if (to === undefined || to === position || to === position + node.nodeSize || to < 0 || to > doc.content.size || doc.resolve(to).depth !== 0) return false
  tr.delete(position, position + node.nodeSize)
  const destination = tr.mapping.map(to, -1)
  tr.insert(destination, node)
  tr.setSelection(Selection.near(tr.doc.resolve(destination)))
  return true
}
