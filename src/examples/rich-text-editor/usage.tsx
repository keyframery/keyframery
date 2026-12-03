import { RichTextEditor, type DocumentV1 } from "@/components/ui/rich-text-editor"

const draft: DocumentV1 = {
  version: 1,
  type: "doc",
  blocks: [{ type: "paragraph", content: [{ type: "text", text: "The replacement ships on Friday." }] }],
}

export default function Example() {
  return <RichTextEditor label="Delivery reply" defaultValue={draft} />
}
