<script setup lang="ts">
import { shallowRef } from "vue"

import {
  RichTextEditor, RichTextEditorCommand, RichTextEditorViewport,
  type DocumentV1, type RichTextEditorProps,
} from "@/components/keyframery/rich-text-editor"

const draft = shallowRef<DocumentV1 | string>({ version: 1, type: "doc", blocks: [] })
const changed: RichTextEditorProps["onValueChange"] = (next, details) => {
  if (typeof next === "string") details.cancel()
}
</script>

<template>
  <RichTextEditor v-model:value="draft" label="Delivery draft" format="json" speed="slow" :on-value-change="changed">
    <RichTextEditorViewport />
    <RichTextEditorCommand value="bold">
      <template #render="{ props }">
        <button v-bind="props" type="button">Bold</button>
      </template>
    </RichTextEditorCommand>
  </RichTextEditor>

  <!-- @vue-expect-error layout must be composer or document -->
  <RichTextEditor layout="compact" />
  <!-- @vue-expect-error commands require a string value -->
  <RichTextEditorCommand :value="1" />
</template>
