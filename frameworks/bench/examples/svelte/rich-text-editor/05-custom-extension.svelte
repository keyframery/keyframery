<!-- Custom extension -->
<script lang="ts">
import { Extension } from "@tiptap/core"
import { Stamp } from "@lucide/svelte"
import { RichTextEditor, type RichTextEditorItem } from "$lib/components/keyframery/rich-text-editor"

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
</script>

<RichTextEditor label="Review notes" format="html" counts="none" extensions={[ReviewStamp]}
  defaultValue="<p>The north route is ready for a second look.</p>" class="max-w-2xl self-start"
  toolbar={["bold", "italic", "|", stamp]} bubbleMenu={["bold", stamp]} slashCommands={[stamp]} />
