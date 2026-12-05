<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {}
export type RichTextEditorUploadStatusProps = Omit<PartProps<typeof parts.UploadStatus>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorUploadStatusProps>()
</script>

<template>
  <parts.UploadStatus v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope" v-if="$slots.default">
      <slot v-bind="scope"></slot>
    </template>
  </parts.UploadStatus>
</template>
