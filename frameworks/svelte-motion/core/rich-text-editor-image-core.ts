import type { Editor } from "@tiptap/core"
import { Image, type ImageOptions } from "@tiptap/extension-image"
import { nodeViewFor } from "$lib/components/keyframery/core/rich-text-editor-node-view-core"

export function activateImageResize(editor: Editor, options: Partial<ImageOptions>) {
  const image = nodeViewFor(editor, Image.configure(options))
  if (image) editor.view.setProps({ nodeViews: { ...editor.view.props.nodeViews, image } })
}
