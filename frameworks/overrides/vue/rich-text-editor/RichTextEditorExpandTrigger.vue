<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {}
export type RichTextEditorExpandTriggerProps = Omit<PartProps<typeof parts.ExpandTrigger>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorExpandTriggerProps>()
</script>

<template>
  <parts.ExpandTrigger v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope" v-if="$slots.default">
      <slot v-bind="scope"></slot>
    </template>
  </parts.ExpandTrigger>
</template>
