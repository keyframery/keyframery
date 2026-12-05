import type { Node } from "@tiptap/pm/model"
import type { EditorView } from "@tiptap/pm/view"
import { Decoration } from "@tiptap/pm/view"

export function createFind() {
  let query = ""
  let index = 0
  let matches: { from: number; to: number }[] = []
  let searchedDoc: Node | undefined

  function search(doc: Node) {
    if (searchedDoc === doc) return
    searchedDoc = doc
    matches = []
    if (!query) return
    const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu")
    doc.descendants((node, pos) => {
      if (!node.isTextblock) return
      const text = node.textBetween(0, node.content.size, "", "\ufffc")
      for (const match of text.matchAll(pattern)) {
        const from = pos + 1 + match.index!
        matches.push({ from, to: from + match[0].length })
      }
      return false
    })
    index = Math.min(index, Math.max(0, matches.length - 1))
  }

  return {
    query(value: string) {
      query = value.slice(0, 250)
      index = 0
      searchedDoc = undefined
    },
    read(doc: Node) {
      search(doc)
      return { query, index: matches.length ? index + 1 : 0, total: matches.length }
    },
    decorations(doc: Node) {
      search(doc)
      return matches.map(({ from, to }, position) => Decoration.inline(from, to, {
        "data-rte-find-match": "", ...(position === index ? { "data-rte-find-current": "" } : {}),
      }))
    },
    next(view: EditorView, direction: 1 | -1) {
      search(view.state.doc)
      if (!matches.length) return
      index = (index + matches.length + direction) % matches.length
      const match = matches[index]
      if (!match) return
      view.setProps({})
      const dom = view.domAtPos(match.from).node
      const anchor = dom instanceof Element ? dom : dom.parentElement
      anchor?.scrollIntoView({ block: "nearest" })
    },
    replace(view: EditorView, value: string, all: boolean) {
      search(view.state.doc)
      const match = matches[index]
      if (!match) return null
      const tr = view.state.tr
      const targets = all ? [...matches].reverse() : [match]
      for (const match of targets) tr.insertText(value, match.from, match.to)
      return tr
    },
  }
}
