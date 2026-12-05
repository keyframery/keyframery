<script lang="ts">
import type { Editor } from "@tiptap/core"
import type { PartProps, Speed as SpeedValue } from "@/lib/keyframery"
import { parts } from "./parts"

type OwnProps = {
  speed?: SpeedValue
  subtitle?: string
  onReady?: (editor: Editor) => void
  onRetrySave?: () => void
}
export type RichTextEditorProps = Omit<PartProps<typeof parts.Root>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
import { markRaw, onBeforeUnmount, shallowRef } from "vue"
import { Speed } from "@/lib/keyframery"
import EditorContext from "./EditorContext.vue"
import EditorFind from "./EditorFind.vue"
import EditorForms from "./EditorForms.vue"
import EditorMenus from "./EditorMenus.vue"
import EditorRail from "./EditorRail.vue"
import EditorUploads from "./EditorUploads.vue"
import RichTextEditorCount from "./RichTextEditorCount.vue"
import RichTextEditorPlaceholder from "./RichTextEditorPlaceholder.vue"
import RichTextEditorPreview from "./RichTextEditorPreview.vue"
import RichTextEditorStatus from "./RichTextEditorStatus.vue"
import RichTextEditorViewport from "./RichTextEditorViewport.vue"
import { editorPanel } from "./parts"

defineOptions({ inheritAttrs: false })
const props = defineProps<OwnProps & /* @vue-ignore */ RichTextEditorProps>()
const editor = shallowRef<Editor | null>(null)
defineExpose({ editor })
onBeforeUnmount(() => { editor.value = null })

function ready(instance: Editor) {
  editor.value = markRaw(instance)
  props.onReady?.(instance)
}
</script>

<template>
  <Speed :speed="props.speed">
    <parts.Root v-bind="$attrs" @ready="ready">
      <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
      <template #default="scope">
        <slot v-bind="scope">
          <parts.Label class="sr-only">{{ scope.state.label }}</parts.Label>
          <parts.Toolbar v-if="scope.state.layout === 'document'" v-slot="{ state }">
            <EditorRail :tools="state.tools" :block-label="state.blockLabel" :text-color="state.textColor" :alignment="state.alignment" />
          </parts.Toolbar>
          <div class="kf-editor-body">
            <parts.Description v-if="props.subtitle" class="kf-editor-description"><span>{{ props.subtitle }}</span></parts.Description>
            <RichTextEditorViewport />
            <RichTextEditorPlaceholder />
            <RichTextEditorPreview />
            <EditorContext :label-for="scope.state.labelFor" :set-code-language="scope.state.setCodeLanguage" />
          </div>
          <EditorUploads :label-for="scope.state.labelFor" />
          <div v-if="scope.state.layout === 'composer'" class="kf-editor-composer-row" data-editor-composer-row="">
            <parts.Toolbar v-slot="{ state }">
              <EditorRail :tools="state.tools" :block-label="state.blockLabel" :text-color="state.textColor" :alignment="state.alignment" />
            </parts.Toolbar>
            <slot name="footer-action" />
          </div>
          <div v-if="scope.state.counts !== 'none'" class="kf-editor-footer" data-editor-footer="">
            <RichTextEditorCount :label-for="scope.state.labelFor" :locale="$attrs.locale as string | undefined"
              :max-length="($attrs.maxLength ?? $attrs['max-length']) as number | undefined" />
            <div class="kf-editor-footer-end">
              <RichTextEditorStatus :label-for="scope.state.labelFor" :on-retry-save="props.onRetrySave" />
              <slot v-if="scope.state.layout === 'document'" name="footer-action" />
            </div>
          </div>
          <parts.FloatingToolbar :class="editorPanel" v-slot="{ state }">
            <EditorRail :tools="state.tools" :block-label="state.blockLabel" :text-color="state.textColor" :alignment="state.alignment" floating />
          </parts.FloatingToolbar>
          <EditorMenus :label-for="scope.state.labelFor" :active-panel="scope.state.panel" />
          <EditorForms :label-for="scope.state.labelFor" :active-panel="scope.state.panel"
            :dismiss-panel="scope.state.dismissPanel" :modal-final-focus="scope.state.modalFinalFocus"
            :has-upload="!!($attrs.uploadImage ?? $attrs['upload-image'])" />
          <EditorFind :label-for="scope.state.labelFor" />
        </slot>
      </template>
    </parts.Root>
  </Speed>
</template>

<style src="./rich-text-editor.css"></style>
