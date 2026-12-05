<script setup lang="ts">
import { Button as Key } from "@ui-sdk/vue/button"
import type { Choice } from "@/components/keyframery/core/rich-text-editor-core"
import { cn } from "@/lib/utils"
import EditorMenuChoices from "./EditorMenuChoices.vue"
import EditorToolIcon from "./EditorToolIcon.vue"
import EditorTooltip from "./EditorTooltip.vue"
import RichTextEditorMentionOption from "./RichTextEditorMentionOption.vue"
import RichTextEditorSlashItem from "./RichTextEditorSlashItem.vue"
import { editorKey, editorPanel, parts, type LabelFor } from "./parts"

defineProps<{ labelFor: LabelFor; activePanel: string | null }>()
const tableGrid = Array.from({ length: 25 }, (_, index) => ({
  rows: Math.floor(index / 5) + 1, cols: index % 5 + 1,
}))

function paletteGroups(choices: readonly Choice[]) {
  return [
    { label: "Text colour", swatches: choices.filter(choice => choice.id.startsWith("color-")) },
    { label: "Highlight", swatches: choices.filter(choice => choice.id.startsWith("highlight-")) },
  ].filter(group => group.swatches.length)
}

function initials(label: string) {
  return label.trim().split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase()
}

function avatarHue(id: string) {
  return Array.from(id).reduce((hash, letter) => (hash * 31 + letter.codePointAt(0)!) % 360, 0)
}

function secondary(choice: Choice) {
  return choice.mention?.description ?? choice.mention?.role ?? choice.mention?.email
}

function hideImage(event: Event) {
  if (event.currentTarget instanceof HTMLImageElement) event.currentTarget.hidden = true
}
</script>

<template>
  <parts.SlashMenu :key="'slash-' + activePanel" :class="editorPanel" v-slot="{ state }">
    <div v-if="state.panel === 'slash'" data-editor-slash-scroll="">
      <EditorMenuChoices :choices="state.choices" :label-for="labelFor" />
      <p v-if="state.searchStatus" class="kf-editor-menu-status">{{ state.searchStatus }}</p>
    </div>
    <template v-else-if="state.panel === 'color' || state.panel === 'highlight'">
      <div v-for="group in paletteGroups(state.choices)" :key="group.label" class="kf-editor-palette-group">
        <div class="kf-editor-menu-group" aria-hidden="true">{{ labelFor(group.label, group.label) }}</div>
        <div class="kf-editor-palette-row">
          <EditorTooltip v-for="choice in group.swatches" :key="choice.id" :label="choice.label" v-slot="{ trigger }">
            <RichTextEditorSlashItem v-bind="trigger" :value="choice.id" :label="choice.label" :aria-label="choice.label">
              <EditorToolIcon :tool="choice" />
            </RichTextEditorSlashItem>
          </EditorTooltip>
        </div>
      </div>
    </template>
    <template v-else>
      <EditorMenuChoices :choices="state.choices" :label-for="labelFor" />
      <p v-if="state.searchStatus" class="kf-editor-menu-status">{{ state.searchStatus }}</p>
    </template>
  </parts.SlashMenu>
  <parts.MentionList :class="editorPanel" v-slot="{ state }">
    <RichTextEditorMentionOption v-for="choice in state.choices" :key="choice.id" :value="choice.id" :label="choice.label">
      <span class="kf-editor-mention-avatar" :style="{ '--rte-avatar-hue': avatarHue(choice.mention?.id ?? choice.id) }" aria-hidden="true">
        {{ initials(choice.label) }}
        <img v-if="choice.mention?.avatarUrl" :key="choice.mention.avatarUrl" :src="choice.mention.avatarUrl" alt=""
          referrerpolicy="no-referrer" @error="hideImage" />
      </span>
      <span class="kf-editor-mention-copy">
        <span class="kf-editor-option-label">{{ choice.label }}</span>
        <small v-if="secondary(choice)" class="kf-editor-option-detail">{{ secondary(choice) }}</small>
      </span>
    </RichTextEditorMentionOption>
    <p v-if="state.searchStatus" class="kf-editor-menu-status">{{ state.searchStatus }}</p>
  </parts.MentionList>
  <parts.TableMenu :class="editorPanel" v-slot="{ state }">
    <EditorMenuChoices :choices="state.choices" :label-for="labelFor" />
  </parts.TableMenu>
  <parts.BlockMenu :key="'block-' + activePanel" :class="editorPanel" v-slot="{ state }">
    <EditorMenuChoices :choices="state.choices" :label-for="labelFor" />
  </parts.BlockMenu>
  <parts.TablePicker :class="cn(editorPanel, 'kf-editor-table-picker')" v-slot="{ state: { size } }">
    <div class="kf-editor-panel-label">
      <span>{{ labelFor("tableSize", "Table size") }}</span>
      <output aria-live="polite">{{ size.rows }} × {{ size.cols }}</output>
    </div>
    <div class="kf-editor-table-grid">
      <Key
        v-for="{ rows, cols } in tableGrid" :key="rows + 'x' + cols" type="button"
        :aria-label="labelFor('tableDimensions', '{rows} rows × {cols} columns').replace('{rows}', String(rows)).replace('{cols}', String(cols))"
        :data-table-rows="rows" :data-table-cols="cols"
        :data-filled="rows <= size.rows && cols <= size.cols ? '' : undefined"
        :tabindex="rows === size.rows && cols === size.cols ? 0 : -1"
        :class="cn(editorKey, 'kf-editor-table-grid-cell')"
      />
    </div>
  </parts.TablePicker>
</template>
