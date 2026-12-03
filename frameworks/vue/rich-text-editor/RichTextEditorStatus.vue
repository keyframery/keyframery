<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {}
export type RichTextEditorStatusProps = Omit<PartProps<typeof parts.Status>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorStatusProps>()
</script>

<template>
  <parts.Status v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">
        <parts.Summary :label="scope.state.label" :word-count="scope.state.wordCount" :character-count="scope.state.characterCount" :active-marks="scope.state.activeMarks" :excerpt="scope.state.excerpt">{{ scope.state.text }}</parts.Summary>
      </slot>
    </template>
  </parts.Status>
</template>
