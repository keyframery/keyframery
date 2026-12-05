<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {}
export type RichTextEditorCountProps = Omit<PartProps<typeof parts.Count>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorCountProps>()

function countText({ words, characters, counts }: { words: number; characters: number; counts: string }) {
  if (counts === "none") return ""
  const wordsText = `${words} ${words === 1 ? "word" : "words"}`
  const charactersText = `${characters} ${characters === 1 ? "character" : "characters"}`
  if (counts === "words") return wordsText
  if (counts === "characters") return charactersText
  return `${wordsText} · ${charactersText}`
}
</script>

<template>
  <parts.Count v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">
        {{ countText(scope.state) }}
      </slot>
    </template>
  </parts.Count>
</template>
