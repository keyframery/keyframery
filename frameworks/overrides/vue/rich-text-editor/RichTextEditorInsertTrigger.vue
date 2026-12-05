<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { editorKey, parts } from "./parts"

type OwnProps = {}
export type RichTextEditorInsertTriggerProps = Omit<PartProps<typeof parts.InsertTrigger>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorInsertTriggerProps>()
</script>

<template>
  <parts.InsertTrigger v-bind="$attrs" :class="cn(editorKey, $attrs.class as string)">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">
        Insert
      </slot>
    </template>
  </parts.InsertTrigger>
</template>
