<!-- Minimal
Select words for formatting, type / to insert a block, or open the handle beside a paragraph. -->
<script setup lang="ts">
import { RichTextEditor, type DocumentV1 } from "@/components/keyframery/rich-text-editor"

const note: DocumentV1 = {
  version: 1,
  type: "doc",
  blocks: [
    { type: "heading", level: 1, content: [{ type: "text", text: "From the north quay" }] },
    { type: "paragraph", content: [{ type: "text", text: "The first light reached the water just as the morning ferry pulled away." }] },
    { type: "paragraph", content: [] },
  ],
}
</script>

<template>
  <RichTextEditor label="Field notes" :toolbar="false" counts="none" :default-value="note" class="self-start" />
</template>
