import { MarkdownManager } from "@tiptap/markdown"
import type { JSONContent } from "@tiptap/core"
import { Image } from "@tiptap/extension-image"
import { Table } from "@tiptap/extension-table/table"
import type { Node as PMNode, Schema } from "@tiptap/pm/model"
import { defaultEditorSchema, editorExtensions } from "$lib/components/keyframery/core/rich-text-editor-extensions-core"
import { ensureDocumentIds, maxDocumentLength, rectangularTables, safeImage, safeLink, type EditorPolicies } from "$lib/components/keyframery/core/rich-text-editor-model-core"

let manager: MarkdownManager | undefined
function codec() {
  const codecs = { image: Image, table: Table }
  return manager ??= new MarkdownManager({
    extensions: editorExtensions({}, true).map(extension => codecs[extension.name as keyof typeof codecs] ?? extension),
    markedOptions: { gfm: true },
  })
}

function literalHTML(text: string) {
  return text.replace(/^`{3,}[^\n]*\n[\s\S]*?(?:^\s*`{3,}[^\n]*$|$)|^~{3,}[^\n]*\n[\s\S]*?(?:^\s*~{3,}[^\n]*$|$)|(`+)[^\n]*?\1|<!--[^]*?-->|<\/?[a-z][^<>\n]*>|<![^<>\n]*>/gim,
    part => part[0] !== "<" || /^<(?:https?:\/\/|mailto:|[^\s<>]+@[^\s<>]+>)/i.test(part)
      ? part : part.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"))
}

export function readMarkdown(input: string, policy?: EditorPolicies, schema: Schema = defaultEditorSchema()): PMNode {
  if (typeof input !== "string" || input.length > maxDocumentLength) throw new RangeError("Invalid Markdown document")
  const parsed = codec().parse(literalHTML(input))
  let count = 0
  const visit = (node: JSONContent, depth: number): JSONContent[] => {
    if (++count > 50_000 || depth > 48) throw new RangeError("Invalid Markdown document")
    if (node.type === "image") {
      const src = safeImage(node.attrs?.src, policy?.imagePolicy)
      if (!src) return node.attrs?.alt ? [{ type: "text", text: String(node.attrs.alt) }] : []
      return [{ ...node, attrs: { src, alt: String(node.attrs?.alt ?? "").slice(0, 2048), title: node.attrs?.title } }]
    }
    const marks = node.marks?.flatMap(mark => {
      if (mark.type !== "link") return schema.marks[mark.type] ? [mark] : []
      const href = safeLink(mark.attrs?.href, policy?.linkPolicy)
      return href ? [{ type: "link", attrs: { href, title: mark.attrs?.title } }] : []
    })
    const content = node.content?.flatMap(child => visit(child, depth + 1))
    if (node.type === "paragraph" && content?.some(child => child.type === "image")) {
      const blocks: JSONContent[] = []
      let inline: JSONContent[] = []
      for (const item of content) {
        if (item.type === "image") {
          if (inline.length) blocks.push({ type: "paragraph", content: inline })
          blocks.push(item)
          inline = []
        } else inline.push(item)
      }
      if (inline.length) blocks.push({ type: "paragraph", content: inline })
      return blocks
    }
    if (node.type && !schema.nodes[node.type]) return content ?? []
    if (node.type === "doc" && (!content || !content.length)) return [{ type: "doc", content: [{ type: "paragraph" }] }]
    if (node.type === "tableCell" || node.type === "tableHeader") {
      if (!content?.length) return [{ ...node, content: [{ type: "paragraph" }] }]
      if (content.some(child => child.type === "text")) return [{ ...node, content: [{ type: "paragraph", content }] }]
    }
    return [{ ...node, marks, content }]
  }
  const doc = schema.nodeFromJSON(visit(parsed, 0)[0])
  doc.check()
  return ensureDocumentIds(rectangularTables(doc))
}

const markdownMarks = new Set(["bold", "italic", "strike", "code", "link"])
const markdownBlocks = new Set([
  "doc", "paragraph", "heading", "blockquote", "horizontalRule", "codeBlock", "bulletList", "orderedList",
  "listItem", "taskList", "taskItem", "table", "tableRow", "tableHeader", "tableCell", "image", "hardBreak", "text",
])

export function writeMarkdown(doc: PMNode): { content: string; losses: string[] } {
  const losses = new Set<string>()
  function clean(node: JSONContent): JSONContent[] {
    const attrs = node.attrs
    if (attrs?.textAlign || attrs?.dir || (node.type === "image" && (attrs?.width || attrs?.align))) losses.add("block-style")
    if (attrs && (attrs.colspan > 1 || attrs.rowspan > 1 || attrs.colwidth)) losses.add("table-structure")
    if (node.type === "table" && node.content?.[0]?.content?.some(cell => cell.type !== "tableHeader")) losses.add("table-structure")
    if (node.type === "mention") {
      losses.add("mention")
      return [{ type: "text", text: `@${attrs?.label ?? attrs?.id ?? ""}` }]
    }
    const marks = node.marks?.filter(mark => {
      if (markdownMarks.has(mark.type)) return true
      losses.add("inline-style")
      return false
    })
    const content = node.content?.flatMap(clean)
    if (!markdownBlocks.has(node.type ?? "")) {
      losses.add("block-structure")
      if (node.type === "detailsSummary") return [{ type: "paragraph", content }]
      return content ?? []
    }
    return [{ ...node, marks, content }]
  }
  const [content] = clean(doc.toJSON())
  return { content: content ? codec().serialize(content) : "", losses: [...losses] }
}
