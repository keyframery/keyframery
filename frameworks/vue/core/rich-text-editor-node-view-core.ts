import { getExtensionField, getRenderedAttributes, type Editor, type NodeConfig } from "@tiptap/core"
import type { Node as TiptapNode } from "@tiptap/core"
import type { NodeViewConstructor } from "@tiptap/pm/view"

export function nodeContext(editor: Editor, extension: TiptapNode) {
  const type = editor.schema.nodes[extension.name]
  if (!type) throw new RangeError(`Missing editor node: ${extension.name}`)
  return {
    editor,
    name: extension.name,
    options: extension.options,
    storage: extension.storage,
    type,
  }
}

export function nodeViewFor(editor: Editor, extension: TiptapNode): NodeViewConstructor | undefined {
  const render = getExtensionField<NodeConfig["addNodeView"]>(extension, "addNodeView", nodeContext(editor, extension))?.()
  if (!render) return
  return (node, view, getPos, decorations, innerDecorations) => render({
    editor, node, view, getPos, decorations, innerDecorations, extension,
    HTMLAttributes: getRenderedAttributes(node, editor.extensionManager.attributes),
  })
}
