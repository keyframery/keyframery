import MarkdownIt, { type Token } from "markdown-it"
import { Fragment, Schema, type Node as PMNode } from "prosemirror-model"
import { MarkdownParser, MarkdownSerializer, defaultMarkdownParser, defaultMarkdownSerializer } from "prosemirror-markdown"
import {
  editorSchema, ensureDocumentIds, maxDocumentLength, rectangularTables, safeImage, safeLink, type EditorPolicies,
} from "$lib/components/keyframery/core/rich-text-editor-model-core"

// Markdown permits images in text runs. Import them as inline placeholders, then promote
// them to the editor's block image type while keeping the adjacent text and marks.
const importSchema = new Schema({
  nodes: editorSchema.spec.nodes.update("image", { ...editorSchema.nodes.image.spec, group: "inline", inline: true }),
  marks: editorSchema.spec.marks,
})
const tokenizer = new MarkdownIt("commonmark", { html: false, maxNesting: 48 }).enable(["table", "strikethrough"])
tokenizer.validateLink = () => true

function normalizeInline(token: Token, policy?: EditorPolicies) {
  const links: boolean[] = []
  for (const child of token.children ?? []) {
    if (child.type === "link_open") {
      const href = safeLink(child.attrGet("href"), policy?.linkPolicy)
      links.push(Boolean(href))
      if (href) child.attrSet("href", href)
      else child.type = "unsafe_link_open"
    } else if (child.type === "link_close" && !links.pop()) {
      child.type = "unsafe_link_close"
    } else if (child.type === "image") {
      const src = safeImage(child.attrGet("src"), policy?.imagePolicy)
      if (src) child.attrSet("src", src)
      else {
        child.type = "text"
        child.content = child.children?.map((part) => part.content).join("") ?? child.content
        child.children = null
      }
    }
  }
}

tokenizer.core.ruler.after("inline", "rich-text-editor", (state) => {
  const listTypes: string[] = []
  let currentItem: Token | undefined
  const next: Token[] = []
  for (const token of state.tokens) {
    if (token.type === "bullet_list_open" || token.type === "ordered_list_open") listTypes.push(token.type)
    if (token.type === "bullet_list_close" || token.type === "ordered_list_close") listTypes.pop()
    if (token.type === "list_item_open") currentItem = token
    if (token.type === "list_item_close") currentItem = undefined
    if (token.type === "inline") {
      const first = token.children?.[0]
      const task = first?.type === "text" && token.content.match(/^\[([xX ])\](?:[ \t]+|$)/)
      if (task && currentItem && listTypes.at(-1) === "bullet_list_open") {
        currentItem.attrSet("data-task-checked", String(task[1] !== " "))
        first.content = first.content.slice(task[0].length)
        if (!first.content) token.children?.shift()
      }
      currentItem = undefined
      normalizeInline(token, (state.env as { policy?: EditorPolicies }).policy)
    }
    if (token.type === "th_close" || token.type === "td_close") next.push(new state.Token("paragraph_close", "p", -1))
    next.push(token)
    if (token.type === "th_open" || token.type === "td_open") next.push(new state.Token("paragraph_open", "p", 1))
  }
  state.tokens = next
})

function tokenTitle(token: Token) {
  const title = token.attrGet("title")
  return typeof title === "string" ? title.slice(0, 1024) : null
}

const parser = new MarkdownParser(importSchema, tokenizer, {
  ...defaultMarkdownParser.tokens,
  strong: { mark: "bold" },
  em: { mark: "italic" },
  s: { mark: "strike" },
  unsafe_link: { ignore: true },
  ordered_list: { block: "ordered_list", getAttrs: (token) => ({ order: Number(token.attrGet("start") ?? 1) }) },
  list_item: {
    block: "list_item",
    getAttrs: (token) => ({ checked: token.attrGet("data-task-checked") === null ? null : token.attrGet("data-task-checked") === "true" }),
  },
  fence: { block: "code_block", noCloseToken: true, getAttrs: (token) => {
    const language = token.info.trim().split(/\s+/, 1)[0] ?? ""
    return { language: /^[\w+-]{1,32}$/.test(language) ? language : null }
  } },
  image: { node: "image", getAttrs: (token) => ({
    src: token.attrGet("src"),
    alt: (token.children?.map((part) => part.content).join("") ?? token.content).slice(0, 2048),
    title: tokenTitle(token),
  }) },
  link: { mark: "link", getAttrs: (token) => ({
    href: token.attrGet("href"), title: tokenTitle(token),
  }) },
  table: { block: "table" },
  thead: { ignore: true },
  tbody: { ignore: true },
  tr: { block: "table_row" },
  th: { block: "table_header" },
  td: { block: "table_cell" },
})

export function readMarkdown(input: string, policy?: EditorPolicies): PMNode {
  if (typeof input !== "string" || input.length > maxDocumentLength) throw new RangeError("Invalid rich text document")
  const imported = parser.parse(input, { policy })
  let nodes = 0
  function convert(node: PMNode): PMNode[] {
    if (++nodes > 50_000) throw new RangeError("Invalid rich text document")
    const name = node.type.name
    const type = editorSchema.nodes[name]
    if (!type) throw new RangeError("Unsupported Markdown document structure")
    if (node.isText) {
      const marks = node.marks.map((mark) => {
        const target = editorSchema.marks[mark.type.name]
        if (!target) throw new RangeError("Unsupported Markdown text formatting")
        return target.create(mark.attrs)
      })
      return [editorSchema.text(node.textContent, marks)]
    }
    const children: PMNode[] = []
    node.forEach((child) => children.push(...convert(child)))
    if (name === "paragraph" || name === "heading") {
      if (children.some((child) => child.type.name === "image")) {
        const blocks: PMNode[] = []
        let inline: PMNode[] = []
        for (const child of children) {
          if (child.type.name === "image") {
            if (inline.length) blocks.push(type.create(node.attrs, inline))
            inline = []
            blocks.push(child)
          } else {
            inline.push(child)
          }
        }
        if (inline.length) blocks.push(type.create(node.attrs, inline))
        return blocks
      }
    }
    if (name === "bullet_list" && children.some((item) => item.attrs.checked !== null)) {
      const lists: PMNode[] = []
      let group: PMNode[] = []
      for (const child of children) {
        const first = group[0]
        if (first && (first.attrs.checked === null) !== (child.attrs.checked === null)) {
          lists.push((first.attrs.checked === null ? type : editorSchema.nodes.task_list).create(null, group))
          group = []
        }
        group.push(child)
      }
      const first = group[0]
      if (first) lists.push((first.attrs.checked === null ? type : editorSchema.nodes.task_list).create(null, group))
      return lists
    }
    const result = type.createAndFill(node.attrs, Fragment.fromArray(children))
    if (!result) throw new RangeError("Unsupported Markdown document structure")
    return [result]
  }
  const [document] = convert(imported)
  if (!document) throw new RangeError("Unsupported Markdown document structure")
  return ensureDocumentIds(rectangularTables(document))
}

const baseNodes = defaultMarkdownSerializer.nodes
const baseMarks = defaultMarkdownSerializer.marks
const transparent = { open: "", close: "" }
const markdownMarks = {
  bold: baseMarks.strong!, italic: baseMarks.em!, code: baseMarks.code!, link: baseMarks.link!,
  strike: { open: "~~", close: "~~", mixable: true, expelEnclosingWhitespace: true },
  underline: transparent, subscript: transparent, superscript: transparent,
  color: transparent, highlight: transparent, font: transparent, size: transparent,
}
const cellSerializer = new MarkdownSerializer({
  ...baseNodes,
  paragraph(state, node) { state.renderInline(node, false) },
}, markdownMarks)
const serializer = new MarkdownSerializer({
  ...baseNodes,
  image(state, node, parent, index) {
    baseNodes.image!(state, node, parent, index)
    state.closeBlock(node)
  },
  code_block(state, node) {
    const longest = (node.textContent.match(/`+/g) ?? []).reduce((length, run) => Math.max(length, run.length), 2)
    const fence = state.repeat("`", longest + 1)
    state.write(fence + (node.attrs.language ?? "") + "\n")
    state.text(node.textContent, false)
    state.write("\n")
    state.write(fence)
    state.closeBlock(node)
  },
  task_list(state, node) {
    state.renderList(node, "  ", (index) => node.child(index).attrs.checked ? "- [x] " : "- [ ] ")
  },
  mention(state, node) {
    state.text(`@${node.attrs.label}`)
  },
  upload() {},
  table(state, node) {
    node.forEach((row, _offset, index) => {
      const cells: string[] = []
      row.forEach((cell) => {
        const pieces: string[] = []
        cell.forEach((block) => {
          if (block.isTextblock && block.type.name !== "code_block") {
            const paragraph = editorSchema.nodes.paragraph.create(null, block.content)
            const value = cellSerializer.serialize(editorSchema.nodes.doc.create(null, paragraph))
            pieces.push(value.replace(/\\?\r?\n/g, " "))
          } else {
            pieces.push(state.esc(block.textContent))
          }
        })
        cells.push(pieces.join(" ").replace(/\|/g, "\\|"))
      })
      state.write(`| ${cells.join(" | ")} |\n`)
      if (index === 0) state.write(`| ${cells.map(() => "---").join(" | ")} |\n`)
    })
    state.closeBlock(node)
  },
}, markdownMarks)

export function writeMarkdown(doc: PMNode): { content: string; losses: string[] } {
  const losses = new Set<string>()
  doc.descendants((node, _position, parent, index) => {
    if (node.attrs.align || node.attrs.dir) losses.add("block-style")
    if (node.type.name === "mention") losses.add("mention")
    if (node.marks.some((mark) => !["bold", "italic", "code", "link", "strike"].includes(mark.type.name))) losses.add("inline-style")
    if (node.type.name === "table_row") {
      node.forEach((cell) => {
        if ((index === 0) !== (cell.type.name === "table_header") || cell.childCount !== 1 ||
          cell.firstChild?.type.name !== "paragraph" || /\n/.test(cell.textContent)) losses.add("table-structure")
        else cell.firstChild.forEach((child) => {
          if (child.type.name === "hard_break") losses.add("table-structure")
        })
      })
    }
    if (node.type.name === "hard_break" && parent && index === parent.childCount - 1) losses.add("hard-break")
  })
  return { content: serializer.serialize(doc), losses: [...losses] }
}
