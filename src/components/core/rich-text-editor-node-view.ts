import { getExtensionField, getRenderedAttributes, type Editor, type NodeConfig } from "@tiptap/core"
import type { Node as TiptapNode } from "@tiptap/core"
import type { NodeViewConstructor } from "@tiptap/pm/view"

export function nodeContext(editor: Editor, extension: TiptapNode) {
  return {
    editor,
    name: extension.name,
    options: extension.options,
    storage: extension.storage,
    type: editor.schema.nodes[extension.name],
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
