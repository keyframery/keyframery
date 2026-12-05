<script setup lang="ts">
import { useTemplateRef } from "vue"
import { Copy, ExternalLink, Unlink2, Upload } from "@lucide/vue"
import { Button as Key } from "@ui-sdk/vue/button"
import {
  AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogDescription, AlertDialogTitle,
} from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/keyframery/dialog"
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { cn } from "@/lib/utils"
import EditorDecorativeField from "./EditorDecorativeField.vue"
import EditorField from "./EditorField.vue"
import EditorTooltip from "./EditorTooltip.vue"
import { editorIconKey, editorKey, editorPanel, parts, type LabelFor } from "./parts"

defineProps<{
  activePanel: string | null
  dismissPanel: (restoreFocus?: boolean) => void
  modalFinalFocus: () => HTMLElement | undefined
  labelFor: LabelFor
  hasUpload: boolean
}>()

const file = useTemplateRef<HTMLInputElement>("file")
const linkActions = [
  { id: "open-link", key: "openLink", label: "Open link", icon: ExternalLink },
  { id: "copy-link", key: "copyLink", label: "Copy link", icon: Copy },
  { id: "unlink", key: "removeLink", label: "Remove link", icon: Unlink2 },
]
</script>

<template>
  <parts.LinkPopover :class="editorPanel" v-slot="{ state: { link } }">
    <form class="kf-editor-form" novalidate>
      <p class="kf-editor-panel-title">{{ link ? labelFor("editLink", "Edit link") : labelFor("insertLink", "Insert link") }}</p>
      <EditorField :label="labelFor('linkAddress', 'Link address')" name="href" inputmode="url" :default-value="link?.href" />
      <EditorField :label="labelFor('displayText', 'Display text')" name="text" />
      <p data-editor-form-error="" role="alert" />
      <div class="kf-editor-panel-actions">
        <div v-if="link" class="kf-editor-link-actions">
          <EditorTooltip v-for="action in linkActions" :key="action.id" :label="labelFor(action.key, action.label)"
            :trigger-class="editorIconKey" v-slot="{ trigger }">
            <Key v-bind="trigger" type="button"
              :data-editor-action="action.id" :aria-label="labelFor(action.key, action.label)">
              <component :is="action.icon" :size="16" :stroke-width="1.5" aria-hidden="true" />
            </Key>
          </EditorTooltip>
        </div>
        <Key type="button" :class="editorKey" data-editor-action="cancel">{{ labelFor("cancel", "Cancel") }}</Key>
        <Button type="submit" size="sm" variant="primary">{{ labelFor("saveLink", "Save link") }}</Button>
      </div>
    </form>
  </parts.LinkPopover>
  <Dialog :open="activePanel === 'image'" @open-change="(open, details) => !open && dismissPanel(details.reason !== 'outside-press')">
    <DialogBackdrop />
    <DialogContent inline class="kf-editor-modal" :final-focus="modalFinalFocus">
      <parts.ImageDialog v-slot="{ state: { image } }">
        <form class="kf-editor-form" novalidate>
          <DialogTitle>{{ image ? labelFor("editImage", "Edit image") : labelFor("insertImage", "Insert image") }}</DialogTitle>
          <EditorField :label="labelFor('imageUrl', 'Image URL')" name="src" inputmode="url" :default-value="image?.src" />
          <div v-if="hasUpload && !image" class="kf-editor-file">
            <input ref="file" class="sr-only" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" tabindex="-1" />
            <Button type="button" size="sm" :class="editorKey" @click="file?.click()">
              <Upload :size="16" :stroke-width="1.5" aria-hidden="true" />
              {{ labelFor("chooseFile", "Choose file") }}
            </Button>
            <span class="kf-editor-file-name" data-editor-file-name="" aria-live="polite" />
          </div>
          <EditorField :label="labelFor('altText', 'Alt text')" name="alt" :default-value="image?.alt" />
          <EditorDecorativeField :label="labelFor('decorativeImage', 'Decorative image')" :default-checked="image?.alt === ''" />
          <div v-if="image" class="kf-editor-form-columns">
            <EditorField :label="labelFor('imageWidth', 'Width (px)')" name="width" inputmode="numeric" :default-value="image.width?.toString()" />
            <div class="kf-editor-field">
              <span>{{ labelFor("alignment", "Alignment") }}</span>
              <Select name="align" :default-value="image.align || 'start'" presentation="popover" :items="[
                { value: 'start', label: labelFor('align-start', 'Start') },
                { value: 'center', label: labelFor('align-center', 'Center') },
                { value: 'end', label: labelFor('align-end', 'End') },
              ]">
                <SelectTrigger :aria-label="labelFor('alignment', 'Alignment')"><SelectValue /></SelectTrigger>
                <SelectContent />
              </Select>
            </div>
          </div>
          <p data-editor-form-error="" role="alert" />
          <div class="kf-editor-panel-actions">
            <Key v-if="image" type="button" :class="cn(editorKey, 'kf-editor-remove')" data-editor-action="removeImage">
              {{ labelFor("removeImage", "Remove image") }}
            </Key>
            <Key type="button" :class="editorKey" data-editor-action="cancel">{{ labelFor("cancel", "Cancel") }}</Key>
            <Button type="submit" size="sm" variant="primary">{{ image ? labelFor("saveImage", "Save image") : labelFor("insertImage", "Insert image") }}</Button>
          </div>
        </form>
      </parts.ImageDialog>
    </DialogContent>
  </Dialog>
  <AlertDialog :open="activePanel === 'clear'" @open-change="open => !open && dismissPanel(true)">
    <AlertDialogBackdrop />
    <AlertDialogContent inline class="kf-editor-modal" initial-focus="[data-editor-action=cancel]" :final-focus="modalFinalFocus">
      <parts.ClearDialog>
        <div class="kf-editor-form">
          <AlertDialogTitle>{{ labelFor("clearDraftQuestion", "Clear draft?") }}</AlertDialogTitle>
          <AlertDialogDescription>{{ labelFor("clearDraftDescription", "This replaces the current draft. You can undo the change in the editor.") }}</AlertDialogDescription>
          <div class="kf-editor-panel-actions">
            <Key :class="editorKey" type="button" data-editor-action="cancel">{{ labelFor("cancel", "Cancel") }}</Key>
            <Button size="sm" variant="primary" type="button" data-editor-action="confirm-clear"
              :data-agent-confirm="labelFor('confirmClear', 'Replace or clear the current draft')">
              {{ labelFor("clearDraftNow", "Clear draft now") }}
            </Button>
          </div>
        </div>
      </parts.ClearDialog>
    </AlertDialogContent>
  </AlertDialog>
</template>
