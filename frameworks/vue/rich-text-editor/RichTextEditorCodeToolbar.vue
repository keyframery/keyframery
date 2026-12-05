<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {}
export type RichTextEditorCodeToolbarProps = Omit<PartProps<typeof parts.CodeToolbar>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorCodeToolbarProps>()
</script>

<template>
  <parts.CodeToolbar v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope" v-if="$slots.default">
      <slot v-bind="scope"></slot>
    </template>
  </parts.CodeToolbar>
</template>
