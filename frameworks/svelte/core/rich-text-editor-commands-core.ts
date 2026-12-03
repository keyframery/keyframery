import {
  exitCode, lift, setBlockType, wrapIn,
} from "prosemirror-commands"
import { redo, undo } from "prosemirror-history"
import {
  InputRule, textblockTypeInputRule, wrappingInputRule,
} from "prosemirror-inputrules"
import { Fragment, Slice, type MarkType, type Node as PMNode } from "prosemirror-model"
import {
  liftListItem, sinkListItem, wrapInList,
} from "prosemirror-schema-list"
import { NodeSelection, Selection, TextSelection, type Command, type EditorState, type Transaction } from "prosemirror-state"
import {
  addColumnAfter, addColumnBefore, addRowAfter, addRowBefore, deleteColumn, deleteRow,
  deleteTable, toggleHeaderRow,
} from "prosemirror-tables"
import {
  editorSchema, newStructuralId, safeImage, safeLink, stylePresets,
  type EditorPolicies, type Mark,
} from "$lib/components/keyframery/core/rich-text-editor-model-core"

const { nodes, marks } = editorSchema
const listTypes = [nodes.bullet_list, nodes.ordered_list, nodes.task_list]

export type EditorCommand =
  | { type: "mark"; mark: Mark["type"]; value?: string }
  | { type: "block"; block: "paragraph" | "heading" | "quote" | "codeBlock" | "bulletList" | "orderedList" | "taskList"; level?: number; language?: string }
  | { type: "align"; value: "start" | "center" | "end" | "justify" }
  | { type: "direction"; value: "ltr" | "rtl" | "auto" }
  | { type: "link"; href: string; text?: string; title?: string }
  | { type: "image"; src: string; alt: string; decorative?: boolean; title?: string }
  | { type: "mention"; id: string; label: string }
  | { type: "insertText"; text: string }
  | { type: "table"; action: "insert" | "addRowBefore" | "addRowAfter" | "deleteRow" | "addColumnBefore" | "addColumnAfter" | "deleteColumn" | "toggleHeader" | "deleteTable"; rows?: number; columns?: number }
  | { type: "clearFormat" | "unlink" | "removeImage" | "undo" | "redo" | "indent" | "outdent" | "hardBreak" | "rule" | "clear" }

export type MarkState = boolean | "mixed"

export const indentList = sinkListItem(nodes.list_item)
export const outdentList = liftListItem(nodes.list_item)

function markRange(state: EditorState, type: MarkType) {
  const { $head, empty } = state.selection
  if (!empty || !$head.parent.inlineContent) return null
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
  const inside = markRange(state, marks.link)?.mark
  const { $from } = state.selection
  const mark = inside ?? marks.link.isInSet($from.nodeAfter?.marks ?? [])
  return mark ? { href: String(mark.attrs.href), title: mark.attrs.title as string | undefined } : null
}

export function selectionImage(state: EditorState) {
  if (!(state.selection instanceof NodeSelection) || state.selection.node.type !== nodes.image) return null
  const { src, alt, title } = state.selection.node.attrs
  return { src: String(src), alt: String(alt), title: title as string | undefined }
}

export function selectionMarks(state: EditorState): Partial<Record<Mark["type"], MarkState>> {
  const { empty, $from, from, to } = state.selection
  const active: Partial<Record<Mark["type"], MarkState>> = {}
  if (empty) {
    for (const mark of state.storedMarks ?? $from.marks()) active[mark.type.name as Mark["type"]] = true
    return active
  }
  const seen = new Map<MarkType, number>()
  let textNodes = 0
  state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText) return
    textNodes++
    for (const mark of node.marks) seen.set(mark.type, (seen.get(mark.type) ?? 0) + 1)
  })
  for (const [type, amount] of seen) active[type.name as Mark["type"]] = amount === textNodes || "mixed"
  return active
}

function editMark(mark: Mark["type"], value: string | undefined): Command {
  return (state, dispatch) => {
    const type = Object.hasOwn(marks, mark) ? marks[mark] : undefined
    if (!type || mark === "link") return false
    const styled = Object.hasOwn(stylePresets, mark)
    if (styled && (typeof value !== "string" || !Object.hasOwn(stylePresets[mark as keyof typeof stylePresets], value))) return false
    const { from, to, empty, $from } = state.selection
    if ($from.parent.type === nodes.code_block) return false
    const nextMark = type.create(styled ? { value } : undefined)
    const tr = state.tr
    if (empty) {
      const current = state.storedMarks ?? $from.marks()
      if (styled ? nextMark.isInSet(current) : type.isInSet(current)) tr.removeStoredMark(type)
      else {
        for (const currentMark of current) if (currentMark.type.excludes(type)) tr.removeStoredMark(currentMark.type)
        tr.addStoredMark(nextMark)
      }
    } else {
      let present = true
      let hasText = false
      state.doc.nodesBetween(from, to, (node) => {
        if (!node.isText) return
        hasText = true
        present &&= Boolean(styled ? nextMark.isInSet(node.marks) : type.isInSet(node.marks))
      })
      if (!hasText) return false
      if (present) tr.removeMark(from, to, type)
      else {
        // An explicit format command takes precedence over an excluding mark.
        for (const other of Object.values(marks)) if (other !== type && other.excludes(type)) tr.removeMark(from, to, other)
        tr.addMark(from, to, nextMark)
      }
    }
    dispatch?.(tr.scrollIntoView())
    return true
  }
}

function changeBlockAttrs(attributes: { align?: string | null; dir?: string | null }, clear = false): Command {
  return (state, dispatch) => {
    const tr = state.tr
    const { from, to, empty, $from } = state.selection
    const update = (node: PMNode, pos: number) => {
      if (node.type === nodes.paragraph || node.type === nodes.heading) {
        const attrs = { ...node.attrs, ...attributes }
        if (attrs.dir !== node.attrs.dir || attrs.align !== node.attrs.align) tr.setNodeMarkup(pos, null, attrs)
      }
    }
    if (empty && $from.depth) update($from.parent, $from.before())
    else state.doc.nodesBetween(from, to, update)
    if (clear) tr.removeMark(from, to).setStoredMarks([])
    if (!tr.docChanged && !tr.storedMarksSet) return false
    dispatch?.(tr.scrollIntoView())
    return true
  }
}

function toggleList(kind: "bullet_list" | "ordered_list" | "task_list"): Command {
  return (state, dispatch, view) => {
    const { $from, $to } = state.selection
    for (let depth = $from.depth - 1; depth > 0; depth--) {
      const list = $from.node(depth)
      if (!listTypes.includes(list.type)) continue
      if (depth > $to.depth || $from.start(depth) !== $to.start(depth)) break
      if (list.type === nodes[kind]) return outdentList(state, dispatch, view)
      const pos = $from.before(depth)
      const tr = state.tr.setNodeMarkup(pos, nodes[kind])
      list.forEach((item, offset) => {
        tr.setNodeMarkup(pos + 1 + offset, null, { ...item.attrs, checked: kind === "task_list" ? Boolean(item.attrs.checked) : null })
      })
      dispatch?.(tr.scrollIntoView())
      return true
    }
    return wrapInList(nodes[kind])(state, dispatch, view)
  }
}

function replaceSelection(node: PMNode): Command {
  return (state, dispatch) => {
    dispatch?.(state.tr.replaceSelectionWith(node, false).scrollIntoView())
    return true
  }
}

function editLink(command: Extract<EditorCommand, { type: "link" }> | { type: "unlink" }, policy: EditorPolicies, insertOnly = false): Command {
  return (state, dispatch) => {
    if (state.selection.$from.parent.type === nodes.code_block) return false
    const { empty } = state.selection
    const existing = insertOnly ? null : markRange(state, marks.link)
    const { from, to } = existing ?? state.selection
    const tr = state.tr
    if (command.type === "unlink") {
      if (empty && !existing) return false
      dispatch?.(tr.removeMark(from, to, marks.link).removeStoredMark(marks.link).scrollIntoView())
      return true
    }
    const href = safeLink(command.href, policy.linkPolicy)
    if (!href || (command.title !== undefined && (typeof command.title !== "string" || command.title.length > 500))) return false
    const text = command.text
    if (text !== undefined && (typeof text !== "string" || !text.trim() || text.length > 10_000 || /[\r\n]/.test(text))) return false
    const mark = marks.link.create({ href, title: command.title ?? null })
    if (text !== undefined) tr.replaceWith(from, to, editorSchema.text(text, [mark]))
    else if (from !== to) tr.removeMark(from, to, marks.code).addMark(from, to, mark)
    else return false
    dispatch?.(tr.scrollIntoView())
    return true
  }
}

const tableCommands = {
  addRowBefore, addRowAfter, deleteRow, addColumnBefore, addColumnAfter, deleteColumn, toggleHeader: toggleHeaderRow, deleteTable,
}

function insertTable(rows = 3, columns = 3): Command {
  return (state, dispatch) => {
    if (!Number.isInteger(rows) || !Number.isInteger(columns) || rows < 1 || columns < 1 || rows * columns > 1000) return false
    const table = nodes.table.create({ id: newStructuralId() },
      Array.from({ length: rows }, (_, row) => nodes.table_row.create({ id: newStructuralId() },
        Array.from({ length: columns }, () => (row ? nodes.table_cell : nodes.table_header).createAndFill({ id: newStructuralId() })!))))
    const tr = state.tr.replaceSelectionWith(table, false)
    const start = tr.doc.resolve(tr.mapping.map(state.selection.from, -1))
    tr.setSelection(Selection.findFrom(start, 1, true) ?? tr.selection)
    dispatch?.(tr.scrollIntoView())
    return true
  }
}

function blockCommand(command: Extract<EditorCommand, { type: "block" }>): Command | undefined {
  switch (command.block) {
    case "paragraph": return setBlockType(nodes.paragraph)
    case "heading": {
      const level = command.level ?? 1
      if (Number.isInteger(level) && level >= 1 && level <= 6) return setBlockType(nodes.heading, { level })
      return undefined
    }
    case "quote": return (state, dispatch, view) => {
      const { $from, $to } = state.selection
      const quote = $from.blockRange($to, parent => parent.type === nodes.blockquote)
      if (quote && quote.depth > 0) {
        const depth = quote.depth - 1
        const index = $from.index(depth)
        const content = state.doc.slice(quote.start, quote.end).content
        if (!$from.node(depth).canReplace(index, index + 1, content)) return lift(state, dispatch, view)
        dispatch?.(state.tr.lift(quote, depth).scrollIntoView())
        return true
      }
      if (wrapIn(nodes.blockquote)(state, dispatch, view)) return true
      // The first block in a list item must stay a paragraph. Quote the containing list.
      const range = $from.blockRange($to, parent => parent.type !== nodes.list_item && !listTypes.includes(parent.type))
      if (!range || !range.parent.canReplaceWith(range.startIndex, range.endIndex, nodes.blockquote)) return false
      dispatch?.(state.tr.wrap(range, [{ type: nodes.blockquote }]).scrollIntoView())
      return true
    }
    case "codeBlock":
      if (command.language !== undefined && (typeof command.language !== "string" || !/^[\w+-]{1,30}$/.test(command.language))) return undefined
      return setBlockType(nodes.code_block, { language: command.language ?? null })
    case "bulletList": return toggleList("bullet_list")
    case "orderedList": return toggleList("ordered_list")
    case "taskList": return toggleList("task_list")
  }
}

export function emptyDocument(doc: PMNode) {
  const first = doc.firstChild
  return doc.childCount === 1 && first?.type === nodes.paragraph && first.childCount === 0
}

export function resolveCommand(command: EditorCommand, policy: EditorPolicies = {}, insertOnly = false): Command | undefined {
  switch (command.type) {
    case "mark": return editMark(command.mark, command.value)
    case "clearFormat": return changeBlockAttrs({ align: null, dir: null }, true)
    case "align": return ["start", "center", "end", "justify"].includes(command.value) ? changeBlockAttrs({ align: command.value }) : undefined
    case "direction": return ["ltr", "rtl", "auto"].includes(command.value) ? changeBlockAttrs({ dir: command.value }) : undefined
    case "block": return blockCommand(command)
    case "link": return editLink(command, policy, insertOnly)
    case "unlink": return editLink({ type: "unlink" }, policy)
    case "image": {
      const src = safeImage(command.src, policy.imagePolicy)
      if (!src || typeof command.alt !== "string" || (!command.alt.trim() && !command.decorative) || command.alt.length > 500) return undefined
      if (command.title !== undefined && (typeof command.title !== "string" || command.title.length > 500)) return undefined
      return (state, dispatch) => {
        const image = selectionImage(state)
        const node = nodes.image.create({
          id: image && state.selection instanceof NodeSelection ? state.selection.node.attrs.id : newStructuralId(),
          src, alt: command.decorative ? "" : command.alt.trim(), title: command.title ?? null,
        })
        return replaceSelection(node)(state, dispatch)
      }
    }
    case "removeImage": return (state, dispatch) => {
      if (!selectionImage(state)) return false
      dispatch?.(state.tr.deleteSelection().scrollIntoView())
      return true
    }
    case "mention":
      if (typeof command.id !== "string" || !/^[\p{L}\p{N}_.:@-]{1,120}$/u.test(command.id) ||
          typeof command.label !== "string" || !command.label.trim() || command.label.length > 200) return undefined
      return replaceSelection(nodes.mention.create({ id: command.id, label: command.label.trim().replace(/^@/, "") }))
    case "insertText": return (state, dispatch) => {
      if (typeof command.text !== "string" || command.text.length === 0 || command.text.length > 100_000) return false
      const text = command.text.replace(/\r\n?/g, "\n")
      const tr = state.tr
      if (state.selection.$from.parent.type === nodes.code_block || !text.includes("\n")) tr.insertText(text)
      else {
        const paragraphs = text.split("\n").map((line) => nodes.paragraph.create(null, line ? editorSchema.text(line) : undefined))
        tr.replaceSelection(Slice.maxOpen(Fragment.fromArray(paragraphs)))
      }
      dispatch?.(tr.scrollIntoView())
      return true
    }
    case "table": return command.action === "insert"
      ? insertTable(command.rows, command.columns)
      : Object.hasOwn(tableCommands, command.action) ? tableCommands[command.action] : undefined
    case "rule": return replaceSelection(nodes.horizontal_rule.create())
    case "hardBreak": return (state, dispatch, view) => exitCode(state, dispatch, view)
      || replaceSelection(nodes.hard_break.create())(state, dispatch)
    case "indent": return indentList
    case "outdent": return outdentList
    case "undo": return undo
    case "redo": return redo
    case "clear": return (state, dispatch) => {
      if (emptyDocument(state.doc)) return false
      dispatch?.(state.tr.replaceWith(0, state.doc.content.size, nodes.paragraph.create()).scrollIntoView())
      return true
    }
  }
}

function inlineRule(match: RegExp, type: MarkType) {
  return new InputRule(match, (state, found, start, end) => {
    const [, delimiters, text] = found
    if (delimiters === undefined || text === undefined) return null
    const from = start + found[0].length - delimiters.length
    return state.tr.insertText(text, from, end).addMark(from, from + text.length, type.create()).removeStoredMark(type)
  }, { inCodeMark: false })
}

export const editorInputRules = [
  textblockTypeInputRule(/^(#{1,6}) $/, nodes.heading, (match) => ({ level: match[1]!.length })),
  textblockTypeInputRule(/^```([a-zA-Z0-9_+-]{1,30})? $/, nodes.code_block, (match) => ({ language: match[1] ?? null })),
  wrappingInputRule(/^([-+*]) $/, nodes.bullet_list),
  wrappingInputRule(/^(\d{1,6})[.)] $/, nodes.ordered_list, (match) => ({ order: Number(match[1]) }), (match, previous) => previous.childCount + previous.attrs.order === Number(match[1])),
  new InputRule(/^-?\s*\[([ xX])\] $/, (state, match, start, end) => {
    const adjusted = state.tr.delete(start, end)
    const $from = adjusted.selection.$from
    const checked = match[1]?.toLowerCase() === "x"
    if ($from.depth >= 3 && $from.node(-1).type === nodes.list_item && $from.node(-2).childCount === 1) {
      const list = $from.node(-2)
      if (list.type !== nodes.task_list) adjusted.setNodeMarkup($from.before(-2), nodes.task_list)
      adjusted.setNodeMarkup($from.before(-1), null, { ...$from.node(-1).attrs, checked })
      return adjusted
    }
    const staged = state.apply(adjusted)
    let result: Transaction | null = null
    wrapInList(nodes.task_list)(staged, (wrapped) => {
      for (const step of wrapped.steps) adjusted.step(step)
      adjusted.setSelection(TextSelection.create(adjusted.doc, wrapped.selection.from))
      const item = adjusted.selection.$from
      if (item.node(-1).type === nodes.list_item) {
        adjusted.setNodeMarkup(item.before(-1), null, { id: newStructuralId(), checked })
      }
      result = adjusted
    })
    return result
  }, { inCodeMark: false }),
  wrappingInputRule(/^> $/, nodes.blockquote),
  inlineRule(/(?:^|\s)(\*\*([^*\n]+)\*\*)$/, marks.bold),
  inlineRule(/(?:^|\s)(\*([^*\n]+)\*)$/, marks.italic),
  inlineRule(/(?:^|\s)(_(?!_)([^_\n]+)_)$/, marks.italic),
  inlineRule(/(?:^|\s)(~~([^~\n]+)~~)$/, marks.strike),
  inlineRule(/(?:^|\s)(`([^`\n]+)`)$/, marks.code),
]

export function ensureStructuralIds(tr: Transaction) {
  const seen = new Set<string>()
  tr.doc.descendants((node, position, parent) => {
    if (!Object.hasOwn(node.attrs, "id") || node.type === nodes.mention) return
    const previousId = typeof node.attrs.id === "string" ? node.attrs.id : ""
    const id = previousId && !seen.has(previousId) ? previousId : newStructuralId()
    seen.add(id)
    const checked = node.type === nodes.list_item
      ? parent?.type === nodes.task_list ? Boolean(node.attrs.checked) : null
      : undefined
    if (id !== previousId || (checked !== undefined && checked !== node.attrs.checked)) {
      tr.setNodeMarkup(position, null, { ...node.attrs, id, ...(checked !== undefined && { checked }) })
    }
  })
  return tr
}
