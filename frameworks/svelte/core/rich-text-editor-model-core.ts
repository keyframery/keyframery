import { tokenize } from "$lib/components/keyframery/core/code-block-core"
import { DOMParser as PMDOMParser, Fragment, Mark as PMMark, Schema, type DOMOutputSpec, type MarkSpec, type Node as PMNode, type NodeSpec } from "prosemirror-model"
import { schema as basicSchema } from "prosemirror-schema-basic"
import { addListNodes } from "prosemirror-schema-list"
import { tableNodes } from "prosemirror-tables"

export type Alignment = "start" | "center" | "end" | "justify"
export type Direction = "ltr" | "rtl" | "auto"
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6
export type PlainMark = "bold" | "italic" | "underline" | "strike" | "code" | "subscript" | "superscript"
export type StyledMark = "color" | "highlight" | "font" | "size"
export type Mark =
  | { type: PlainMark }
  | { type: "link"; href: string; title?: string }
  | { type: StyledMark; value: string }
export type Inline = { type: "text"; text: string; marks?: Mark[] }
  | { type: "hardBreak" }
  | { type: "mention"; id: string; label: string }
type BlockStyle = { align?: Alignment; dir?: Direction }
export type Block =
  | ({ type: "paragraph"; content: Inline[] } & BlockStyle)
  | ({ type: "heading"; level: HeadingLevel; content: Inline[] } & BlockStyle)
  | { type: "list"; kind: "bullet" | "ordered" | "task"; start?: number; items: { id: string; checked?: boolean; blocks: Block[] }[] }
  | { type: "quote"; blocks: Block[] }
  | { type: "codeBlock"; language?: string; text: string }
  | { type: "rule" }
  | { type: "image"; id: string; src: string; alt: string; title?: string }
  | { type: "table"; id: string; rows: { id: string; cells: { id: string; header: boolean; blocks: Block[] }[] }[] }
export type DocumentV1 = { version: 1; type: "doc"; blocks: Block[] }
export type RichTextValue =
  | { format: "json"; content: DocumentV1 }
  | { format: "html" | "markdown"; content: string }
export type UrlPolicy = { base?: string; schemes?: readonly string[]; origins?: readonly string[] }
export type EditorPolicies = { linkPolicy?: UrlPolicy; imagePolicy?: UrlPolicy }

export const stylePresets = {
  color: { neutral: "inherit", red: "#a6203b", amber: "#925a00", green: "#14724c", blue: "#245cae", violet: "#7041b0" },
  highlight: { yellow: "#fff0a6", green: "#d8f5b3", blue: "#dcecff", violet: "#ebdeff", pink: "#ffe0ea" },
  font: { sans: "system-ui", serif: "Georgia, serif", mono: "ui-monospace, monospace" },
  size: { small: "0.875em", normal: "1em", large: "1.25em", "extra-large": "1.5em" },
} as const
const styleProperties = { color: "color", highlight: "background-color", font: "font-family", size: "font-size" } as const
const styleMarks = Object.keys(stylePresets) as StyledMark[]
const alignments = ["start", "center", "end", "justify"] as const
const directions = ["ltr", "rtl", "auto"] as const
const MAX_DEPTH = 48
const MAX_ITEMS = 50_000
export const maxDocumentLength = 2_000_000
const idPattern = /^[\p{L}\p{N}_.:@-]{1,120}$/u
const languagePattern = /^[a-z0-9_+-]{1,32}$/i

let idCounter = 0
export function newStructuralId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `rte-${Date.now().toString(36)}-${++idCounter}`
}

function safeURL(input: unknown, image: boolean, policy?: UrlPolicy): string | null {
  if (typeof input !== "string" || !input || input.length > 4096) return null
  const value = input.trim()
  if (!value || /[\u0000-\u0020\u007f\\]/u.test(value) || value.startsWith("//")) return null
  try {
    const url = new URL(value, policy?.base)
    const allowed = image ? ["https:"] : ["https:", "http:", "mailto:", "tel:"]
    if (!allowed.includes(url.protocol) || url.username || url.password) return null
    if (policy?.schemes && !policy.schemes.some((scheme) => scheme.replace(/:?$/, ":") === url.protocol)) return null
    if (policy?.origins && !policy.origins.includes(url.origin)) return null
    if ((url.protocol === "mailto:" || url.protocol === "tel:") && (!url.pathname || /%0[ad]/i.test(url.href))) return null
    if (image && /\.(?:svgz?|xhtml|html?)\/?$/i.test(decodeURIComponent(url.pathname))) return null
    return url.href
  } catch {
    return null
  }
}

export function safeLink(input: unknown, policy?: UrlPolicy): string | null {
  return safeURL(input, false, policy)
}
export function safeImage(input: unknown, policy?: UrlPolicy): string | null {
  return safeURL(input, true, policy)
}

function isChoice<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return typeof value === "string" && choices.includes(value as T)
}
function preset(type: StyledMark, value: unknown): string | null {
  if (typeof value !== "string" || !Object.hasOwn(stylePresets[type], value)) return null
  return (stylePresets[type] as Record<string, string>)[value] ?? null
}
function validId(value: unknown): value is string {
  return typeof value === "string" && idPattern.test(value)
}
function structuralAttrs(node: HTMLElement) {
  const id = node.getAttribute("data-rte-id")
  return { id: validId(id) ? id : null }
}
function textBlockAttrs(node: HTMLElement): BlockStyle {
  const align = node.getAttribute("data-rte-align")
  const dir = node.getAttribute("dir")
  return { ...(isChoice(align, alignments) && { align }), ...(isChoice(dir, directions) && { dir }) }
}
function formatTextBlock(node: PMNode, tag: string): DOMOutputSpec {
  const { align, dir } = node.attrs
  return [tag, { "data-rte-whitespace": "", "data-rte-align": align, dir, style: align ? `text-align:${align}` : null }, 0]
}
const idAttr = { id: { default: null, validate: "string|null" } }
const stylingAttrs = { align: { default: null, validate: "string|null" }, dir: { default: null, validate: "string|null" } }
const tableSpecs = tableNodes({ tableGroup: "block", cellContent: "block+", cellAttributes: {} })
const customTableSpecs = {
  table: {
    ...tableSpecs.table, attrs: idAttr,
    parseDOM: [{ tag: "table", getAttrs: structuralAttrs }],
    toDOM: (node: PMNode) => ["div", { "data-slot": "rich-text-editor-table-scroll", role: "region", "aria-label": "Table", tabindex: 0 }, ["table", { "data-slot": "rich-text-editor-table", "data-rte-id": node.attrs.id }, ["tbody", 0]]],
  },
  table_row: {
    ...tableSpecs.table_row, attrs: idAttr,
    parseDOM: [{ tag: "tr", getAttrs: structuralAttrs }],
    toDOM: (node: PMNode) => ["tr", { "data-rte-id": node.attrs.id }, 0],
  },
  table_cell: {
    ...tableSpecs.table_cell, attrs: { ...tableSpecs.table_cell.attrs, ...idAttr },
    parseDOM: [{ tag: "td", getAttrs: structuralAttrs }],
    toDOM: (node: PMNode) => ["td", { "data-rte-id": node.attrs.id }, 0],
  },
  table_header: {
    ...tableSpecs.table_header, attrs: { ...tableSpecs.table_header.attrs, ...idAttr },
    parseDOM: [{ tag: "th", getAttrs: structuralAttrs }],
    toDOM: (node: PMNode) => ["th", { "data-rte-id": node.attrs.id, scope: "col" }, 0],
  },
} satisfies Record<string, NodeSpec>
const nodeSpecs = addListNodes(basicSchema.spec.nodes, "paragraph block*", "block")
  .append(customTableSpecs)
  .update("paragraph", {
    ...basicSchema.spec.nodes.get("paragraph"), attrs: stylingAttrs,
    parseDOM: [
      { tag: "p[data-rte-whitespace]", preserveWhitespace: "full", getAttrs: textBlockAttrs },
      { tag: "p", getAttrs: textBlockAttrs },
    ],
    toDOM: (node) => formatTextBlock(node, "p"),
  })
  .update("heading", {
    ...basicSchema.spec.nodes.get("heading"), attrs: { ...stylingAttrs, level: { default: 1, validate: "number" } },
    parseDOM: Array.from({ length: 6 }, (_, i) => {
      const tag = `h${i + 1}`
      const getAttrs = (node: HTMLElement) => ({ ...textBlockAttrs(node), level: i + 1 })
      return [
        { tag: `${tag}[data-rte-whitespace]`, preserveWhitespace: "full" as const, getAttrs },
        { tag, getAttrs },
      ]
    }).flat(),
    toDOM: (node) => formatTextBlock(node, `h${node.attrs.level}`),
  })
  .update("code_block", {
    ...basicSchema.spec.nodes.get("code_block"),
    attrs: { language: { default: null, validate: "string|null" } },
    parseDOM: [{ tag: "pre", preserveWhitespace: "full", getAttrs: (node) => ({ language: node.getAttribute("data-rte-language") }) }],
    toDOM: ({ attrs }) => ["pre", { "data-rte-language": attrs.language }, ["code", 0]],
  })
  .update("image", {
    group: "block", atom: true, draggable: true,
    attrs: { ...idAttr, src: { validate: "string" }, alt: { default: "", validate: "string" }, title: { default: null, validate: "string|null" } },
    parseDOM: [{
      tag: "img[src]",
      getAttrs: (node) => {
        const src = safeImage(node.getAttribute("src"))
        return src ? { ...structuralAttrs(node), src, alt: node.getAttribute("alt") ?? "", title: node.getAttribute("title") } : false
      },
    }],
    toDOM: ({ attrs }) => ["figure", { "data-slot": "rich-text-editor-image" }, ["img", { src: attrs.src, alt: attrs.alt, title: attrs.title, "data-rte-id": attrs.id }]],
  })
  .update("list_item", {
    content: "paragraph block*", defining: true,
    attrs: { ...idAttr, checked: { default: null, validate: "boolean|null" } },
    parseDOM: [{ tag: "li", getAttrs: (node) => ({ ...structuralAttrs(node), checked: node.hasAttribute("data-rte-checked") ? node.getAttribute("data-rte-checked") === "true" : null }) }],
    toDOM: ({ attrs }) => ["li", { "data-rte-id": attrs.id, "data-rte-checked": attrs.checked, "data-slot": attrs.checked == null ? null : "rich-text-editor-task-item" }, 0],
  })
  .addToEnd("task_list", {
    group: "block", content: "list_item+",
    parseDOM: [{ tag: "ul[data-rte-task-list]", priority: 75 }],
    toDOM: () => ["ul", { "data-rte-task-list": "" }, 0],
  })
  .addToEnd("mention", {
    inline: true, group: "inline", atom: true, selectable: false, marks: "",
    attrs: { id: { validate: "string" }, label: { validate: "string" } },
    parseDOM: [{ tag: "span[data-rte-mention]", getAttrs: (node) => ({ id: node.getAttribute("data-rte-mention"), label: (node.textContent ?? "").replace(/^@/, "") }) }],
    toDOM: ({ attrs }) => ["span", { "data-slot": "rich-text-editor-mention", "data-rte-mention": attrs.id }, `@${attrs.label}`],
    leafText: ({ attrs }) => `@${attrs.label}`,
  })
  .addToEnd("upload", {
    group: "block", atom: true, attrs: { id: { validate: "string" } },
    toDOM: () => ["div", { "data-slot": "rich-text-editor-upload-status" }],
  })

function simpleMark(tag: string, aliases: string[] = [], excludes?: string): MarkSpec {
  return { excludes, parseDOM: [tag, ...aliases].map((tag) => ({ tag })), toDOM: () => [tag, 0] }
}
const markSpecs: Record<PlainMark | "link" | StyledMark, MarkSpec> = {
  bold: simpleMark("strong", ["b"]),
  italic: simpleMark("em", ["i"]),
  underline: simpleMark("u"),
  strike: simpleMark("s", ["strike", "del"]),
  subscript: simpleMark("sub", [], "subscript superscript"),
  superscript: simpleMark("sup", [], "subscript superscript"),
  link: {
    attrs: { href: { validate: "string" }, title: { default: null, validate: "string|null" } },
    inclusive: false,
    parseDOM: [{ tag: "a[href]", getAttrs: (node) => {
      const href = safeLink(node.getAttribute("href"))
      return href ? { href, title: node.getAttribute("title") } : false
    } }],
    toDOM: ({ attrs }) => ["a", { ...attrs, rel: "noreferrer noopener" }, 0],
  },
  color: styledMark("color"), highlight: styledMark("highlight"), font: styledMark("font"), size: styledMark("size"),
  code: { ...simpleMark("code", [], "_"), code: true },
}
function styledMark(type: StyledMark): MarkSpec {
  const attr = `data-rte-${type}`
  return {
    attrs: { value: { validate: "string" } },
    parseDOM: [{ tag: `span[${attr}]`, getAttrs: (node) => {
      const value = node.getAttribute(attr)
      return preset(type, value) ? { value } : false
    } }],
    toDOM: ({ attrs }) => ["span", { [attr]: attrs.value, style: `${styleProperties[type]}:${preset(type, attrs.value)}` }, 0],
  }
}
type EditorNodeType = "doc" | "paragraph" | "heading" | "text" | "blockquote" | "hard_break" | "horizontal_rule" |
  "code_block" | "image" | "bullet_list" | "ordered_list" | "task_list" | "list_item" | "mention" | "upload" |
  "table" | "table_row" | "table_header" | "table_cell"
export const editorSchema = new Schema<EditorNodeType, Mark["type"]>({ nodes: nodeSpecs, marks: markSpecs })
export const emptyDocument: DocumentV1 = { version: 1, type: "doc", blocks: [{ type: "paragraph", content: [] }] }

function badDocument(): never {
  throw new RangeError("Invalid rich text document")
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) badDocument()
  return value as Record<string, unknown>
}
function array(value: unknown): unknown[] {
  if (!Array.isArray(value) || value.length > MAX_ITEMS) badDocument()
  return value
}
function optionalString(value: unknown, max: number): string | undefined {
  if (value === undefined) return undefined
  if (typeof value !== "string" || value.length > max) badDocument()
  return value
}
function validateId(value: unknown, seen?: Set<string>): string {
  if (!validId(value) || seen?.has(value)) badDocument()
  seen?.add(value)
  return value
}
function validLevel(value: unknown): value is HeadingLevel {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 6
}
function validOrder(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 999_999_999
}
function validLanguage(value: unknown) {
  return typeof value === "string" && languagePattern.test(value) ? value : null
}

export function readJSON(input: unknown, policy?: EditorPolicies): PMNode {
  const source = record(input)
  if (source.version !== 1 || source.type !== "doc") badDocument()
  let items = 0
  let chars = 0
  const ids = new Set<string>()

  function visit(depth: number) {
    if (++items > MAX_ITEMS || depth > MAX_DEPTH) badDocument()
  }
  function plain(value: unknown): string {
    if (typeof value !== "string" || (chars += value.length) > maxDocumentLength) badDocument()
    return value
  }
  function marks(input: unknown): readonly PMMark[] {
    const source = array(input)
    if (source.length > Object.keys(markSpecs).length) badDocument()
    let decoded = PMMark.none
    const seen = new Set<string>()
    for (const run of source) {
      visit(0)
      const mark = record(run)
      if (typeof mark.type !== "string" || !Object.hasOwn(markSpecs, mark.type) || seen.has(mark.type)) badDocument()
      seen.add(mark.type)
      const markType = editorSchema.marks[mark.type as Mark["type"]]
      if (mark.type === "link") {
        const href = safeLink(plain(mark.href), policy?.linkPolicy)
        if (!href) badDocument()
        const title = optionalString(mark.title, 1024)
        if (title !== undefined) plain(title)
        decoded = markType.create({ href, title }).addToSet(decoded)
      } else if (isChoice(mark.type, styleMarks)) {
        if (!preset(mark.type, plain(mark.value))) badDocument()
        decoded = markType.create({ value: mark.value }).addToSet(decoded)
      } else {
        decoded = markType.create().addToSet(decoded)
      }
    }
    if (decoded.length !== source.length) badDocument()
    return decoded
  }
  function inline(value: unknown, depth: number): PMNode[] {
    return array(value).map((input) => {
      visit(depth)
      const node = record(input)
      switch (node.type) {
        case "text": {
          const text = plain(node.text)
          if (!text) badDocument()
          return editorSchema.text(text, node.marks === undefined ? undefined : marks(node.marks))
        }
        case "hardBreak": return editorSchema.nodes.hard_break.create()
        case "mention": {
          const id = validateId(plain(node.id))
          const label = plain(node.label)
          if (!label || label.length > 200) badDocument()
          return editorSchema.nodes.mention.create({ id, label })
        }
        default: return badDocument()
      }
    })
  }
  function blocks(value: unknown, depth: number, fill = true): PMNode[] {
    const children = array(value).map((input) => block(input, depth))
    return children.length || !fill ? children : [editorSchema.nodes.paragraph.create()]
  }
  function block(input: unknown, depth: number): PMNode {
    visit(depth)
    const node = record(input)
    switch (node.type) {
      case "paragraph":
      case "heading": {
        const { align, dir, level } = node
        if (align !== undefined && !isChoice(align, alignments)) badDocument()
        if (dir !== undefined && !isChoice(dir, directions)) badDocument()
        if (node.type === "heading" && !validLevel(level)) badDocument()
        return editorSchema.nodes[node.type].createChecked({ align, dir, level }, inline(node.content, depth + 1))
      }
      case "quote": return editorSchema.nodes.blockquote.createChecked(null, blocks(node.blocks, depth + 1))
      case "rule": return editorSchema.nodes.horizontal_rule.create()
      case "codeBlock": {
        const language = optionalString(node.language, 32)
        if (language !== undefined && !validLanguage(language)) badDocument()
        const text = plain(node.text)
        return editorSchema.nodes.code_block.createChecked({ language }, text ? editorSchema.text(text) : undefined)
      }
      case "image": {
        const id = validateId(plain(node.id), ids)
        const src = safeImage(plain(node.src), policy?.imagePolicy)
        if (!src) badDocument()
        const alt = plain(node.alt)
        const title = optionalString(node.title, 1024)
        if (title !== undefined) plain(title)
        if (alt.length > 2048) badDocument()
        return editorSchema.nodes.image.create({ id, src, alt, title })
      }
      case "list": {
        if (!isChoice(node.kind, ["bullet", "ordered", "task"] as const)) badDocument()
        if (node.start !== undefined && (node.kind !== "ordered" || !validOrder(node.start))) badDocument()
        const kind = node.kind
        const children = array(node.items).map((input) => {
          visit(depth + 1)
          const item = record(input)
          const id = validateId(plain(item.id), ids)
          if (item.checked !== undefined && (kind !== "task" || typeof item.checked !== "boolean")) badDocument()
          const content = blocks(item.blocks, depth + 2)
          if (content[0]?.type !== editorSchema.nodes.paragraph) content.unshift(editorSchema.nodes.paragraph.create())
          return editorSchema.nodes.list_item.createChecked({ id, checked: kind === "task" ? item.checked ?? false : null }, content)
        })
        if (!children.length) badDocument()
        return editorSchema.nodes[`${kind}_list`].createChecked({ order: node.start }, children)
      }
      case "table": {
        const id = validateId(plain(node.id), ids)
        let width: number | undefined
        const rows = array(node.rows).map((input) => {
          visit(depth + 1)
          const row = record(input)
          const rowId = validateId(plain(row.id), ids)
          const cells = array(row.cells)
          width ??= cells.length
          if (!width || width !== cells.length) badDocument()
          return editorSchema.nodes.table_row.createChecked({ id: rowId }, cells.map((input) => {
            visit(depth + 2)
            const cell = record(input)
            const cellId = validateId(plain(cell.id), ids)
            if (typeof cell.header !== "boolean") badDocument()
            const type = cell.header ? editorSchema.nodes.table_header : editorSchema.nodes.table_cell
            return type.createChecked({ id: cellId }, blocks(cell.blocks, depth + 3))
          }))
        })
        if (!rows.length) badDocument()
        return editorSchema.nodes.table.createChecked({ id }, rows)
      }
      default: return badDocument()
    }
  }

  return editorSchema.nodes.doc.createChecked(null, blocks(source.blocks, 0))
}

const fallbackIds = new WeakMap<PMNode, string>()
function nodeId(node: PMNode): string {
  if (validId(node.attrs.id)) return node.attrs.id
  const id = fallbackIds.get(node) ?? newStructuralId()
  fallbackIds.set(node, id)
  return id
}

const structuralTypes = new Set(["list_item", "image", "table", "table_row", "table_header", "table_cell"])
export function ensureDocumentIds(doc: PMNode): PMNode {
  const seen = new Set<string>()
  function assign(node: PMNode, parent?: PMNode): PMNode {
    let result = node
    if (structuralTypes.has(node.type.name)) {
      let id = nodeId(node)
      if (seen.has(id)) id = newStructuralId()
      seen.add(id)
      const checked = node.type.name === "list_item" ? parent?.type.name === "task_list" ? node.attrs.checked ?? false : null : undefined
      if (id !== node.attrs.id || (checked !== undefined && checked !== node.attrs.checked)) {
        result = node.type.create({ ...node.attrs, id, ...(checked !== undefined && { checked }) }, node.content, node.marks)
      }
    }
    if (!node.childCount) return result
    const children: PMNode[] = []
    let changed = false
    node.forEach((child) => {
      const next = assign(child, node)
      children.push(next)
      changed ||= child !== next
    })
    return changed ? result.copy(Fragment.fromArray(children)) : result
  }
  return assign(doc)
}

function mapChildren<T>(node: PMNode, visit: (child: PMNode) => T): T[] {
  const result: T[] = []
  node.forEach((child) => result.push(visit(child)))
  return result
}
function writeMark(mark: PMMark): Mark {
  const type = mark.type.name as Mark["type"]
  if (type === "link") return { type, href: mark.attrs.href, ...(mark.attrs.title != null && { title: mark.attrs.title }) }
  if (isChoice(type, styleMarks)) return { type, value: mark.attrs.value }
  return { type }
}
function writeBlock(node: PMNode): Block {
  const name = node.type.name
  const { align, dir, level, language, src, alt, title } = node.attrs
  let block: Block
  switch (name) {
    case "paragraph":
    case "heading": {
      const content = mapChildren<Inline>(node, (child) => {
        if (child.type.name === "mention") return { type: "mention", id: child.attrs.id, label: child.attrs.label }
        if (child.type.name === "hard_break") return { type: "hardBreak" }
        const marks = child.marks.map(writeMark)
        return { type: "text", text: child.text ?? "", ...(marks.length && { marks }) }
      })
      const style = { ...(align != null && { align }), ...(dir != null && { dir }) }
      block = name === "heading" ? { type: name, content, level, ...style } : { type: name, content, ...style }
      break
    }
    case "blockquote": block = { type: "quote", blocks: writeBlocks(node) }; break
    case "code_block": block = { type: "codeBlock", text: node.textContent, ...(language != null && { language }) }; break
    case "horizontal_rule": block = { type: "rule" }; break
    case "image": block = { type: "image", id: nodeId(node), src, alt, ...(title != null && { title }) }; break
    case "bullet_list":
    case "ordered_list":
    case "task_list": {
      const kind = name === "bullet_list" ? "bullet" : name === "ordered_list" ? "ordered" : "task"
      block = {
        type: "list", kind, ...(kind === "ordered" && { start: node.attrs.order }),
        items: mapChildren(node, (item) => ({
          id: nodeId(item), blocks: writeBlocks(item),
          ...(kind === "task" && { checked: item.attrs.checked === true }),
        })),
      }
      break
    }
    case "table": {
      block = {
        type: "table", id: nodeId(node),
        rows: mapChildren(node, (row) => ({
          id: nodeId(row),
          cells: mapChildren(row, (cell) => ({ id: nodeId(cell), header: cell.type.name === "table_header", blocks: writeBlocks(cell) })),
        })),
      }
      break
    }
    default: return badDocument()
  }
  return block
}
function writeBlocks(node: PMNode): Block[] {
  const blocks = mapChildren(node, (child) => child.type.name === "upload" ? null : writeBlock(child)).filter((block) => block !== null)
  return blocks.length ? blocks : [{ type: "paragraph", content: [] }]
}
export function writeJSON(node: PMNode): DocumentV1 {
  return { version: 1, type: "doc", blocks: writeBlocks(node) }
}

const allowedTags = new Set("p div span h1 h2 h3 h4 h5 h6 br strong b em i u s strike del sub sup code pre blockquote ul ol li a img figure table thead tbody tfoot tr th td hr".split(" "))
const discardTags = new Set("script style iframe object embed svg math meta link base head form input textarea select button template noscript video audio canvas".split(" "))
const htmlNamespace = "http://www.w3.org/1999/xhtml"

function normalizeOfficeLists(root: DocumentFragment) {
  for (const parent of [root, ...root.querySelectorAll("div, section, td, th")]) {
    const stack: { key: string; list: HTMLOListElement | HTMLUListElement }[] = []
    for (const paragraph of Array.from(parent.children)) {
      const match = paragraph.getAttribute("style")?.match(/mso-list\s*:\s*l(\d+)\s+level(\d+)\s+lfo(\d+)/i)
      if (paragraph.localName !== "p" || !match) {
        stack.length = 0
        continue
      }
      const marker = [...paragraph.querySelectorAll("span")].find((span) => /mso-list\s*:\s*ignore/i.test(span.getAttribute("style") ?? ""))
      const text = marker?.textContent?.trim() ?? ""
      const ordered = /^(?:\d+|[a-z]{1,3})[.)]/i.test(text)
      marker?.remove()
      const depth = Math.min(Number(match[2]), stack.length + 1)
      if (depth < 1) continue
      const key = `${match[1]}:${match[3]}:${ordered}`
      stack.length = Math.min(stack.length, depth)
      let current = stack[depth - 1]
      if (current?.key !== key) {
        const list = root.ownerDocument.createElement(ordered ? "ol" : "ul")
        const start = Number.parseInt(text, 10)
        if (ordered && validOrder(start) && start !== 1) list.setAttribute("start", String(start))
        const previous = stack[depth - 2]?.list.lastElementChild
        if (previous) previous.append(list)
        else paragraph.before(list)
        current = { key, list }
        stack[depth - 1] = current
      }
      const item = root.ownerDocument.createElement("li")
      current.list.append(item)
      item.append(paragraph)
    }
  }
}

function normalizedCss(owner: Document, property: string, value: string): string {
  const declaration = owner.createElement("span").style
  declaration.setProperty(property, value)
  return declaration.getPropertyValue(property).toLowerCase().replace(/["']/g, "").trim()
}
const cssPresets = new Map<string, Map<string, string>>()
function tokenForStyle(owner: Document, type: StyledMark, raw: string): string | undefined {
  const property = styleProperties[type]
  let tokens = cssPresets.get(property)
  if (!tokens) {
    tokens = new Map(Object.entries(stylePresets[type]).map(([token, value]) => [normalizedCss(owner, property, value), token]))
    cssPresets.set(property, tokens)
  }
  return tokens.get(raw.toLowerCase().replace(/["']/g, "").trim())
}

/** Build a new, inert, allowlisted DOM tree. The input template is never passed to the editor. */
export function cleanHTML(input: string, owner: Document, policy?: EditorPolicies, clipboard = false): HTMLElement {
  if (typeof input !== "string" || input.length > maxDocumentLength) badDocument()
  const template = owner.createElement("template")
  template.innerHTML = input
  const inert = template.content.ownerDocument
  const result = inert.createElement("div")
  if (clipboard) normalizeOfficeLists(template.content)
  let size = 0

  function copy(node: Node, parent: HTMLElement, depth: number) {
    if (++size > MAX_ITEMS || depth > MAX_DEPTH) badDocument()
    if (node.nodeType === 3) {
      parent.append(inert.createTextNode(node.nodeValue ?? ""))
      return
    }
    if (node.nodeType !== 1) return
    const source = node as HTMLElement
    const tag = source.localName
    if (source.namespaceURI !== htmlNamespace || discardTags.has(tag)) return
    const children = (target: HTMLElement) => {
      for (const child of Array.from(source.childNodes)) copy(child, target, depth + 1)
    }
    const docsWrapper = (tag === "b" || tag === "strong") && source.id.startsWith("docs-internal-guid")
    if (!allowedTags.has(tag) || docsWrapper) {
      children(parent)
      return
    }
    const element = inert.createElement(tag)
    const key = source.getAttribute("data-rte-id")
    if (!clipboard && validId(key) && ["li", "img", "table", "tr", "td", "th"].includes(tag)) element.setAttribute("data-rte-id", key)
    if (tag === "a") {
      const href = safeLink(source.getAttribute("href"), policy?.linkPolicy)
      if (!href) { children(parent); return }
      element.setAttribute("href", href)
    }
    if (tag === "img") {
      const src = safeImage(source.getAttribute("src"), policy?.imagePolicy)
      if (!src) return
      element.setAttribute("src", src)
      element.setAttribute("alt", (source.getAttribute("alt") ?? "").slice(0, 2048))
    }
    if (tag === "a" || tag === "img") {
      const title = source.getAttribute("title")
      if (title !== null) element.setAttribute("title", title.slice(0, 1024))
    }
    if (tag === "ol") {
      const raw = source.getAttribute("start")
      if (raw !== null && /^\d{1,9}$/.test(raw)) element.setAttribute("start", raw)
    }
    if (tag === "li") {
      const checked = source.getAttribute("data-rte-checked") ?? source.getAttribute("data-checked")
      if (checked === "true" || checked === "false") element.setAttribute("data-rte-checked", checked)
      else {
        const checkbox = Array.from(source.children).find((child) => child.matches('input[type="checkbox"]'))
        if (checkbox) element.setAttribute("data-rte-checked", String(checkbox.hasAttribute("checked")))
      }
    }
    if (tag === "ul" && (source.hasAttribute("data-rte-task-list") || Array.from(source.children).some((child) => child.matches('li[data-rte-checked], li[data-checked]') || Array.from(child.children).some((input) => input.matches('input[type="checkbox"]'))))) {
      element.setAttribute("data-rte-task-list", "")
    }
    const directChild = source.firstElementChild
    if (tag === "pre") {
      const language = validLanguage(source.getAttribute("data-rte-language") ?? directChild?.className.match(/(?:^|\s)language-([\w+-]+)/)?.[1])
      if (language) element.setAttribute("data-rte-language", language)
      element.append(inert.createTextNode(source.textContent ?? ""))
      parent.append(element)
      return
    }
    if (tag === "p" || /^h[1-6]$/.test(tag) || tag === "div") {
      const dir = source.getAttribute("dir")
      const align = source.getAttribute("data-rte-align") ?? source.style.textAlign
      const rtl = source.closest("[dir]")?.getAttribute("dir") === "rtl"
      const logicalAlign = align === "left" ? (rtl ? "end" : "start") : align === "right" ? (rtl ? "start" : "end") : align
      const target = tag === "div" && (isChoice(dir, directions) || isChoice(logicalAlign, alignments)) &&
        !Array.from(source.children).some((child) => ["div", "p", "ul", "ol", "blockquote", "table"].includes(child.localName)) ? inert.createElement("p") : element
      if (source.hasAttribute("data-rte-whitespace")) target.setAttribute("data-rte-whitespace", "")
      if (isChoice(dir, directions)) target.setAttribute("dir", dir)
      if (isChoice(logicalAlign, alignments)) target.setAttribute("data-rte-align", logicalAlign)
      if (target !== element) {
        children(target)
        parent.append(target)
        return
      }
    }
    if (!clipboard && tag === "span") {
      const mentionId = source.getAttribute("data-rte-mention")
      const label = source.textContent?.replace(/^@/, "")
      if (validId(mentionId) && label && label.length <= 200) {
        element.setAttribute("data-rte-mention", mentionId)
        element.textContent = `@${label}`
        parent.append(element)
        return
      }
    }
    let content = element
    if (["span", "p", "div", "b", "strong", "i", "em", "a"].includes(tag)) {
      const nativeStyle = source.style
      const decoration = nativeStyle.textDecorationLine || nativeStyle.textDecoration
      const tags = [
        /^(?:bold|[6-9]00)$/.test(nativeStyle.fontWeight) && !["b", "strong"].includes(tag) && "strong",
        /^(?:italic|oblique)/.test(nativeStyle.fontStyle) && !["i", "em"].includes(tag) && "em",
        /\bunderline\b/.test(decoration) && "u",
        /\bline-through\b/.test(decoration) && "s",
      ]
      if (!Array.from(source.children).some((child) => ["div", "p", "ul", "ol", "blockquote", "table"].includes(child.localName))) {
        for (const format of tags) {
          if (!format) continue
          const nested = inert.createElement(format)
          content.append(nested)
          content = nested
        }
        for (const mark of styleMarks) {
          const attr = `data-rte-${mark}`
          const raw = source.getAttribute(attr)
          const value = preset(mark, raw) ? raw : tokenForStyle(inert, mark, nativeStyle.getPropertyValue(styleProperties[mark]))
          if (!value) continue
          const nested = inert.createElement("span")
          nested.setAttribute(attr, value)
          content.append(nested)
          content = nested
        }
      }
    }
    if (tag !== "img") children(content)
    parent.append(element)
  }
  for (const child of Array.from(template.content.childNodes)) copy(child, result, 0)
  return result
}

export function rectangularTables(doc: PMNode): PMNode {
  function normalize(node: PMNode): PMNode {
    if (!node.childCount) return node
    const children = mapChildren(node, normalize)
    if (node.type.name === "table") {
      const width = children.reduce((max, row) => Math.max(max, row.childCount), 0)
      // Bound the size of a ragged imported table before padding it.
      if (width * children.length > MAX_ITEMS) badDocument()
      for (const [index, row] of children.entries()) {
        if (row.childCount === width) continue
        const type = row.firstChild?.type ?? editorSchema.nodes.table_cell
        const padding = Array.from({ length: width - row.childCount }, () => type.createAndFill()!)
        children[index] = row.copy(row.content.append(Fragment.fromArray(padding)))
      }
    }
    const content = Fragment.fromArray(children)
    return node.content.eq(content) ? node : node.copy(content)
  }
  return normalize(doc)
}

export function readHTML(input: string, owner: Document, policy?: EditorPolicies): PMNode {
  const doc = PMDOMParser.fromSchema(editorSchema).parse(cleanHTML(input, owner, policy))
  return ensureDocumentIds(rectangularTables(doc))
}

const voidTags = new Set(["br", "hr", "img"])
function htmlText(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!)
}
function htmlSpec(spec: DOMOutputSpec, content: string): string {
  if (typeof spec === "string") return htmlText(spec)
  if (!Array.isArray(spec)) throw new TypeError("Expected a rich text element spec")
  const [tag, ...parts] = spec as readonly [string, ...unknown[]]
  let attrs = ""
  const first = parts[0]
  if (first && typeof first === "object" && !Array.isArray(first)) {
    parts.shift()
    for (const [name, value] of Object.entries(first)) {
      if (value != null) attrs += ` ${name}="${htmlText(String(value))}"`
    }
  }
  if (voidTags.has(tag)) return `<${tag}${attrs}>`
  return `<${tag}${attrs}>${parts.map((part) => part === 0 ? content : htmlSpec(part as DOMOutputSpec, content)).join("")}</${tag}>`
}
const htmlNodes = new WeakMap<PMNode, string>()
const previewNodes = new WeakMap<PMNode, string>()
const highlightedLanguages = ["ts", "tsx", "js", "jsx", "json", "css", "html", "bash"] as const
export function highlightLanguage(language: unknown) {
  if (typeof language !== "string") return undefined
  const name = language.toLowerCase()
  if (name === "typescript") return "ts"
  if (name === "javascript") return "js"
  return highlightedLanguages.find(candidate => candidate === name)
}
function highlightedCode(node: PMNode, preview: boolean) {
  const language = highlightLanguage(node.attrs.language)
  if (!preview || !language) return htmlText(node.textContent)
  const text = node.textContent
  const lines = tokenize(text, language)
  const html = lines.map((line) => line.map(({ text, kind }) =>
    kind ? `<span data-code-token="${kind}">${htmlText(text)}</span>` : htmlText(text),
  ).join("")).join("\n")
  // The house code display tokenizer suppresses one terminal newline for its line numbers.
  return text.endsWith("\n") ? `${html}\n` : html
}
function serializeHTML(node: PMNode, preview = false): string {
  const cache = preview ? previewNodes : htmlNodes
  const cached = cache.get(node)
  if (cached !== undefined) return cached
  const type = node.type.name
  if (type === "upload") return ""
  let html: string
  if (node.isText) html = htmlText(node.text ?? "")
  else if (type === "code_block") html = highlightedCode(node, preview)
  else html = mapChildren(node, (child) => serializeHTML(child, preview)).join("")
  if (type !== "doc" && !node.isText) {
    const spec = node.type.spec.toDOM?.(node)
    if (spec) html = htmlSpec(spec, html)
  }
  for (let index = node.marks.length - 1; index >= 0; index--) {
    const mark = node.marks[index]!
    const spec = mark.type.spec.toDOM?.(mark, node.isInline)
    if (spec) html = htmlSpec(spec, html)
  }
  cache.set(node, html)
  return html
}
export function writeHTML(node: PMNode): string {
  return serializeHTML(node) || "<p></p>"
}

export function writePreviewHTML(node: PMNode): string {
  return serializeHTML(node, true) || "<p></p>"
}

const textBlocks = new WeakMap<PMNode, string>()
export function documentText(doc: PMNode): string {
  let text = textBlocks.get(doc)
  if (text !== undefined) return text
  if (doc.isTextblock) {
    text = doc.textBetween(0, doc.content.size, "", (leaf) => {
      if (leaf.type.name === "hard_break") return "\n"
      return leaf.type.spec.leafText?.(leaf) ?? ""
    })
  } else {
    text = mapChildren(doc, (child) => child.isBlock && !child.isLeaf ? documentText(child) : null).filter((child) => child !== null).join("\n")
  }
  textBlocks.set(doc, text)
  return text
}

const locales = new Map<string, { words: Intl.Segmenter; graphemes: Intl.Segmenter }>()
function segments(locale?: string) {
  const key = locale ?? ""
  let cached = locales.get(key)
  if (!cached) {
    const create = (language?: string) => ({
      words: new Intl.Segmenter(language, { granularity: "word" }),
      graphemes: new Intl.Segmenter(language, { granularity: "grapheme" }),
    })
    try { cached = create(locale) } catch { cached = create() }
    if (locales.size >= 8) locales.clear()
    locales.set(key, cached)
  }
  return cached
}

const counts = new WeakMap<PMNode, { key: string; wordCount: number; characterCount: number; blocks: number }>()
export function documentCounts(doc: PMNode, locale?: string): { wordCount: number; characterCount: number } {
  const key = locale ?? ""
  const { words, graphemes } = segments(locale)
  function count(node: PMNode) {
    const cached = counts.get(node)
    if (cached?.key === key) return cached
    let wordCount = 0
    let characterCount = 0
    let blocks = 0
    if (node.isTextblock) {
      const text = documentText(node)
      blocks = 1
      for (const word of words.segment(text)) if (word.isWordLike) wordCount++
      for (const _grapheme of graphemes.segment(text)) characterCount++
    } else {
      node.forEach((child) => {
        if (!child.isBlock || child.isLeaf) return
        const result = count(child)
        if (!result.blocks) return
        wordCount += result.wordCount
        characterCount += result.characterCount + Number(blocks > 0)
        blocks += result.blocks
      })
    }
    const result = { key, wordCount, characterCount, blocks }
    counts.set(node, result)
    return result
  }
  const { wordCount, characterCount } = count(doc)
  return { wordCount, characterCount }
}
export function documentExcerpt(doc: PMNode, locale?: string, limit = 160): string {
  let result = ""
  let length = 0
  for (const { segment } of segments(locale).graphemes.segment(documentText(doc))) {
    if (length++ >= limit) break
    result += segment
  }
  return result
}
