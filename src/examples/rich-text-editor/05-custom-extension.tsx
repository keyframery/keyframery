// Custom extension
"use client"

import { Extension } from "@tiptap/core"
import { Stamp } from "lucide-react"
import { RichTextEditor, type RichTextEditorItem } from "@/components/ui/rich-text-editor"

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    reviewStamp: { insertReviewStamp: () => ReturnType }
  }
}

const ReviewStamp = Extension.create({
  name: "reviewStamp",
  addCommands: () => ({
    insertReviewStamp: () => ({ commands }) => commands.insertContent("<p>Needs review</p>"),
  }),
})

const stamp: RichTextEditorItem = {
  id: "review-stamp", label: "Review stamp", icon: Stamp,
  run: editor => editor.chain().focus().insertReviewStamp().run(),
}
export default function CustomExtension() {
  return <RichTextEditor label="Review notes" format="html" counts="none" extensions={[ReviewStamp]}
    defaultValue="<p>The north route is ready for a second look.</p>" className="max-w-2xl [--rich-text-editor-min-height:9rem]"
    toolbar={["bold", "italic", "|", stamp]} bubbleMenu={["bold", stamp]} slashCommands={[stamp]} />
}
