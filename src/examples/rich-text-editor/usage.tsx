import { RichTextEditor } from "@/components/ui/rich-text-editor"

export default function Example() {
  return <RichTextEditor label="Release notes" defaultValue={{
    version: 1,
    type: "doc",
    blocks: [{ type: "paragraph", content: [{ type: "text", text: "The new route opens on Monday." }] }],
  }} />
}
