<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { highlightPreview, parts } from "./parts"

type OwnProps = {}
export type RichTextEditorPreviewProps = Omit<PartProps<typeof parts.Preview>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorPreviewProps>()
</script>

<template>
  <parts.Preview v-bind="$attrs" :class="cn('kf-editor-text', $attrs.class as string)">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">
        <div :key="scope.state.html" :ref="highlightPreview" data-agent-hidden="" data-agent-secret="" v-html="scope.state.html" />
      </slot>
    </template>
  </parts.Preview>
</template>
