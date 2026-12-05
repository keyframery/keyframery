// Minimal
// Select words for formatting, type / to insert a block, or open the handle beside a paragraph.
import { RichTextEditor, type DocumentV1 } from "@/components/ui/rich-text-editor"

const note: DocumentV1 = {
  version: 1,
  type: "doc",
  blocks: [
    { type: "heading", level: 1, content: [{ type: "text", text: "From the north quay" }] },
    { type: "paragraph", content: [{ type: "text", text: "The first light reached the water just as the morning ferry pulled away." }] },
    { type: "paragraph", content: [] },
  ],
}

export default function MinimalEditor() {
  return <RichTextEditor label="Field notes" toolbar={false} counts="none" defaultValue={note} className="self-start" />
}
