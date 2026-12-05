<!-- Custom extension -->
<script setup lang="ts">
import { Extension } from "@tiptap/core"
import { Stamp } from "@lucide/vue"
import { RichTextEditor, type RichTextEditorItem } from "@/components/keyframery/rich-text-editor"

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

<template>
  <RichTextEditor label="Review notes" format="html" counts="none" :extensions="[ReviewStamp]"
    default-value="<p>The north route is ready for a second look.</p>" class="max-w-2xl self-start"
    :toolbar="['bold', 'italic', '|', stamp]" :bubble-menu="['bold', stamp]" :slash-commands="[stamp]" />
</template>
