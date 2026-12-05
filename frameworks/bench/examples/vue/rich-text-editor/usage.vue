<script setup lang="ts">
import { RichTextEditor, type DocumentV1 } from "@/components/keyframery/rich-text-editor"

const draft: DocumentV1 = {
  version: 1,
  type: "doc",
  blocks: [{ type: "paragraph", content: [{ type: "text", text: "The new route opens on Monday." }] }],
}
</script>

<template>
  <RichTextEditor label="Release notes" :default-value="draft" class="self-start" />
</template>
