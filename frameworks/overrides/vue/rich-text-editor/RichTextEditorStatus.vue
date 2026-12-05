<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { defaultLabel, parts, type LabelFor } from "./parts"

type OwnProps = { labelFor?: LabelFor; onRetrySave?: () => void }
export type RichTextEditorStatusProps = Omit<PartProps<typeof parts.Status>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
import { Button } from "@/components/keyframery/button"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<OwnProps & /* @vue-ignore */ RichTextEditorStatusProps>(), { labelFor: defaultLabel })
</script>

<template>
  <parts.Status v-bind="$attrs">
    <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
    <template #default="scope">
      <slot v-bind="scope">
        <parts.Summary :label="scope.state.label" :word-count="scope.state.wordCount"
          :character-count="scope.state.characterCount" :active-marks="scope.state.activeMarks" :excerpt="scope.state.excerpt">
          <template v-if="scope.state.text">
            <span v-if="scope.state.saveState === 'saved'" class="kf-editor-status-dot" aria-hidden="true" />
            {{ scope.state.text }}
            <template v-if="scope.state.saveState === 'error' && onRetrySave">
              <span aria-hidden="true">·</span>
              <Button type="button" variant="ghost" size="sm" class="kf-editor-save-retry" @click="onRetrySave">{{ labelFor("retry", "Retry") }}</Button>
            </template>
          </template>
        </parts.Summary>
      </slot>
    </template>
  </parts.Status>
</template>
