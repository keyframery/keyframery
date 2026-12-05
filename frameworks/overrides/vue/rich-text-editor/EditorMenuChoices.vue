<script setup lang="ts">
import { KbdCombo } from "@/components/keyframery/kbd"
import type { Choice } from "@/components/keyframery/core/rich-text-editor-core"
import EditorToolIcon from "./EditorToolIcon.vue"
import RichTextEditorSlashItem from "./RichTextEditorSlashItem.vue"
import type { LabelFor } from "./parts"

defineProps<{ choices: readonly Choice[]; labelFor: LabelFor }>()
</script>

<template>
  <template v-for="(choice, index) in choices" :key="choice.id">
    <div v-if="choice.group && choice.group !== choices[index - 1]?.group" class="kf-editor-menu-group" aria-hidden="true">
      {{ labelFor(choice.group, choice.group) }}
    </div>
    <RichTextEditorSlashItem :value="choice.id" :label="choice.label" :class="choice.destructive ? 'kf-editor-destructive' : undefined">
      <EditorToolIcon :tool="choice" />
      <span class="kf-editor-option-label">{{ choice.label }}</span>
      <kbd v-if="choice.hint" class="kf-editor-menu-hint" aria-hidden="true">{{ choice.hint }}</kbd>
      <KbdCombo v-else-if="choice.shortcut" class="kf-editor-shortcut" :keys="choice.shortcut.toLowerCase().split('+')" aria-hidden="true" />
    </RichTextEditorSlashItem>
  </template>
</template>
