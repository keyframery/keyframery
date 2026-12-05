<script setup lang="ts">
import { ChevronDown } from "@lucide/vue"
import type { Tool } from "@/components/keyframery/core/rich-text-editor-core"
import { cn } from "@/lib/utils"
import EditorToolIcon from "./EditorToolIcon.vue"
import EditorTooltip from "./EditorTooltip.vue"
import RichTextEditorCommand from "./RichTextEditorCommand.vue"
import RichTextEditorFloatingCommand from "./RichTextEditorFloatingCommand.vue"
import { editorIconKey, editorKey, parts } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps<{
  tools: readonly Tool[]
  blockLabel: string
  textColor?: string
  alignment: string
  floating?: boolean
}>()

function commandClass(id: string) {
  if (id === "heading") return cn(editorKey, "kf-editor-block-type")
  if (id === "align" || id === "insert") return cn(editorKey, "kf-editor-menu-key")
  return editorIconKey
}
</script>

<template>
  <template v-for="tool in tools" :key="tool.id">
    <parts.Separator v-if="tool.separator || tool.id === '|'" />
    <EditorTooltip v-else :label="tool.label" :shortcut="tool.shortcut" :trigger-class="commandClass(tool.id)" v-slot="{ trigger }">
      <component :is="floating ? RichTextEditorFloatingCommand : RichTextEditorCommand" v-bind="trigger"
        :value="tool.id"
        :aria-description="tool.id === 'heading' ? blockLabel : undefined">
        <template v-if="tool.id === 'heading'">
          <span>{{ blockLabel }}</span><ChevronDown :size="16" :stroke-width="1.5" aria-hidden="true" />
        </template>
        <template v-else-if="tool.id === 'align' || tool.id === 'insert'">
          <EditorToolIcon :tool="tool.id === 'align' ? { ...tool, id: 'align-' + alignment } : tool" />
          <ChevronDown :size="16" :stroke-width="1.5" aria-hidden="true" />
        </template>
        <span v-else-if="tool.id === 'color'" class="kf-editor-colour-letter" aria-hidden="true">
          A<span :style="{ backgroundColor: textColor }" />
        </span>
        <EditorToolIcon v-else :tool="tool" />
      </component>
    </EditorTooltip>
  </template>
</template>
