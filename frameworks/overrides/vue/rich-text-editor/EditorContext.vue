<script setup lang="ts">
import { Copy, Ellipsis, GripVertical, Pencil, Plus } from "@lucide/vue"
import { Button as Key } from "@ui-sdk/vue/button"
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { cn } from "@/lib/utils"
import EditorTooltip from "./EditorTooltip.vue"
import { editorIconKey, editorPanel, parts, type LabelFor } from "./parts"

const props = defineProps<{ labelFor: LabelFor; setCodeLanguage: (language: string) => void }>()
const languages = [
  ["plaintext", "Plain text"], ["typescript", "TypeScript"], ["tsx", "TSX"], ["javascript", "JavaScript"],
  ["jsx", "JSX"], ["json", "JSON"], ["css", "CSS"], ["html", "HTML"], ["bash", "Bash"],
] as const
function changeLanguage(value: string | null) {
  if (value) props.setCodeLanguage(value)
}
</script>

<template>
  <parts.BlockInsert :class="cn(editorIconKey, 'kf-editor-block-insert')">
    <Plus :size="16" :stroke-width="1.5" aria-hidden="true" />
  </parts.BlockInsert>
  <parts.BlockHandle :class="cn(editorIconKey, 'kf-editor-block-handle')">
    <GripVertical :size="16" :stroke-width="1.5" aria-hidden="true" />
  </parts.BlockHandle>
  <parts.CellTools :class="cn(editorIconKey, 'kf-editor-cell-tools')">
    <Ellipsis :size="16" :stroke-width="1.5" aria-hidden="true" />
  </parts.CellTools>
  <parts.CodeToolbar class="kf-editor-context kf-editor-code-context" v-slot="{ state }">
    <Select presentation="popover" :value="state.language || 'plaintext'" @value-change="changeLanguage"
      :items="languages.map(([value, text]) => ({ value, label: labelFor(value, text) }))">
      <SelectTrigger :aria-label="labelFor('codeLanguage', 'Code language')" class="kf-editor-language"><SelectValue /></SelectTrigger>
      <SelectContent />
    </Select>
    <EditorTooltip :label="labelFor('copyCode', 'Copy code')" :trigger-class="editorIconKey" v-slot="{ trigger }">
      <Key v-bind="trigger" type="button"
        :aria-label="labelFor('copyCode', 'Copy code')" data-editor-action="copy-code">
        <Copy :size="16" :stroke-width="1.5" aria-hidden="true" />
      </Key>
    </EditorTooltip>
  </parts.CodeToolbar>
  <parts.ImageToolbar :class="cn(editorPanel, 'kf-editor-context')">
    <EditorTooltip :label="labelFor('editImage', 'Edit image')" :trigger-class="editorIconKey" v-slot="{ trigger }">
      <Key v-bind="trigger" type="button"
        :aria-label="labelFor('editImage', 'Edit image')" data-editor-action="edit-image">
        <Pencil :size="16" :stroke-width="1.5" aria-hidden="true" />
      </Key>
    </EditorTooltip>
  </parts.ImageToolbar>
</template>
