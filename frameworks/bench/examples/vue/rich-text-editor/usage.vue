<script setup lang="ts">
import { RichTextEditor, type DocumentV1 } from "@/components/keyframery/rich-text-editor"

const draft: DocumentV1 = {
  version: 1,
  type: "doc",
  blocks: [{ type: "paragraph", content: [{ type: "text", text: "The replacement ships on Friday." }] }],
}
</script>

<template>
  <RichTextEditor label="Delivery reply" :default-value="draft" />
</template>
