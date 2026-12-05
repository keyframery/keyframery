<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { highlightPreview, parts } from "./parts"

type OwnProps = {}
export type RichTextEditorViewportProps = Omit<PartProps<typeof parts.Viewport>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
defineProps<OwnProps & /* @vue-ignore */ RichTextEditorViewportProps>()
</script>

<template>
  <parts.Viewport v-bind="$attrs" :class="cn('kf-editor-text', $attrs.class as string)">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">
        <div v-if="!scope.state.ready && scope.state.html" :key="scope.state.html" :ref="highlightPreview" class="kf-editor-server" role="document"
          data-agent-hidden="" data-agent-secret="" v-html="scope.state.html" />
      </slot>
    </template>
  </parts.Viewport>
</template>
