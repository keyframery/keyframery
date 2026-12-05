<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { defaultLabel, parts, type LabelFor } from "./parts"

type OwnProps = { labelFor?: LabelFor; locale?: string; maxLength?: number }
export type RichTextEditorCountProps = Omit<PartProps<typeof parts.Count>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
import { computed } from "vue"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<OwnProps & /* @vue-ignore */ RichTextEditorCountProps>(), { labelFor: defaultLabel })

const numberFormat = computed(() => {
  try {
    return new Intl.NumberFormat(props.locale)
  } catch {
    return new Intl.NumberFormat()
  }
})

function countText({ words, characters, counts }: { words: number; characters: number; counts: string }) {
  if (counts === "none") return ""
  const label = props.labelFor
  const format = numberFormat.value.format
  return [
    counts !== "characters" && `${format(words)} ${words === 1 ? label("word", "word") : label("words", "words")}`,
    counts !== "words" && (props.maxLength
      ? `${format(characters)} / ${format(props.maxLength)} ${label("characters", "characters")}`
      : `${format(characters)} ${characters === 1 ? label("character", "character") : label("characters", "characters")}`),
  ].filter(Boolean).join(" · ")
}
</script>

<template>
  <parts.Count v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">{{ countText(scope.state) }}</slot>
    </template>
  </parts.Count>
</template>
