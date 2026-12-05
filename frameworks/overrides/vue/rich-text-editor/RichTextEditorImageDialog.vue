<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {}
export type RichTextEditorImageDialogProps = Omit<PartProps<typeof parts.ImageDialog>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorImageDialogProps>()
</script>

<template>
  <parts.ImageDialog v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope" v-if="$slots.default">
      <slot v-bind="scope"></slot>
    </template>
  </parts.ImageDialog>
</template>
