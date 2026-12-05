<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {}
export type RichTextEditorPlaceholderProps = Omit<PartProps<typeof parts.Placeholder>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorPlaceholderProps>()
</script>

<template>
  <parts.Placeholder v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">
        {{ scope.state.text }}
      </slot>
    </template>
  </parts.Placeholder>
</template>
