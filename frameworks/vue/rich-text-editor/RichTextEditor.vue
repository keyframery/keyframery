<script lang="ts">
/* Theming: --rich-text-editor-surface, --rich-text-editor-ink, --rich-text-editor-muted-ink,
   --rich-text-editor-toolbar, --rich-text-editor-selection, --rich-text-editor-radius,
   --rich-text-editor-measure and --rich-text-editor-min-height. */
import type { PartProps, Speed as SpeedValue } from "@/lib/keyframery"
import type { RichTextEditorOptions } from "@/components/keyframery/core/rich-text-editor-core"
import { editorKey, editorPanel, parts } from "./parts"

type OwnProps = {
  speed?: SpeedValue
  subtitle?: string
  onValueChange?: RichTextEditorOptions["onValueChange"]
  onExpandedChange?: RichTextEditorOptions["onExpandedChange"]
  onFocusChange?: RichTextEditorOptions["onFocusChange"]
  onSelectionChange?: RichTextEditorOptions["onSelectionChange"]
  onUploadStateChange?: RichTextEditorOptions["onUploadStateChange"]
  onImportWarning?: RichTextEditorOptions["onImportWarning"]
  uploadImage?: RichTextEditorOptions["uploadImage"]
  searchMentions?: RichTextEditorOptions["searchMentions"]
  searchSlashCommands?: RichTextEditorOptions["searchSlashCommands"]
}
export type RichTextEditorProps = Omit<PartProps<typeof parts.Root>, keyof OwnProps> & OwnProps
</script>

<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button"
import {
  AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogDescription, AlertDialogTitle,
} from "@/components/keyframery/alert-dialog"
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/keyframery/dialog"

import { Speed } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

import LinkGlyph from "./LinkGlyph.vue"
import RichTextEditorCommand from "./RichTextEditorCommand.vue"
import RichTextEditorCount from "./RichTextEditorCount.vue"
import RichTextEditorFloatingCommand from "./RichTextEditorFloatingCommand.vue"
import RichTextEditorMentionOption from "./RichTextEditorMentionOption.vue"
import RichTextEditorSlashItem from "./RichTextEditorSlashItem.vue"
import RichTextEditorPlaceholder from "./RichTextEditorPlaceholder.vue"
import RichTextEditorPreview from "./RichTextEditorPreview.vue"
import RichTextEditorStatus from "./RichTextEditorStatus.vue"
import RichTextEditorViewport from "./RichTextEditorViewport.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<OwnProps & /* @vue-ignore */ RichTextEditorProps>()

function showFileName(event: Event) {
  const field = event.currentTarget as HTMLInputElement
  const label = field.nextElementSibling
  if (label) label.textContent = field.files?.[0]?.name ?? "Choose file"
}
</script>

<template>
  <Speed :speed="props.speed">
    <parts.Root v-bind="{
      ...$attrs,
      onValueChange: props.onValueChange,
      onExpandedChange: props.onExpandedChange,
      onFocusChange: props.onFocusChange,
      onSelectionChange: props.onSelectionChange,
      onUploadStateChange: props.onUploadStateChange,
      onImportWarning: props.onImportWarning,
      uploadImage: props.uploadImage,
      searchMentions: props.searchMentions,
      searchSlashCommands: props.searchSlashCommands,
    }">
      <template #render="scope" v-if="$slots.render"><slot name="render" v-bind="scope" /></template>
      <template #default="scope">
        <slot v-bind="scope">
          <div class="kf-editor-header">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <parts.Label>{{ scope.state.label }}</parts.Label>
              <parts.Description v-if="props.subtitle">{{ props.subtitle }}</parts.Description>
            </div>
          </div>
          <parts.Toolbar v-slot="{ state }">
            <RichTextEditorCommand v-for="tool in state.tools" :key="tool.id" :value="tool.id">
              <LinkGlyph v-if="tool.id === 'link'" />
              <template v-else>{{ tool.glyph ?? tool.label }}</template>
            </RichTextEditorCommand>
          </parts.Toolbar>
          <div class="kf-editor-body">
            <RichTextEditorViewport />
            <RichTextEditorPlaceholder />
            <RichTextEditorPreview />
          </div>
          <parts.UploadStatus v-slot="{ state }">
            <form v-for="upload in state.uploads" :key="upload.id" class="kf-editor-upload-row" :data-upload-id="upload.id" :data-upload-state="upload.state">
              <input type="hidden" name="id" :value="upload.id" />
              <span>{{ upload.name }}</span>
              <template v-if="upload.state === 'needs-alt'">
                <input name="alt" aria-label="Alt text" />
                <label class="kf-editor-check"><input type="checkbox" name="decorative" />Decorative image</label>
                <Button type="submit" :class="editorKey">Upload image</Button>
              </template>
              <progress v-if="upload.state === 'uploading'" aria-label="Image upload progress" :value="upload.progress" :max="1" />
              <template v-if="upload.state === 'error'">
                <span>Upload failed</span>
                <Button :class="editorKey" data-upload-action="retry">Retry</Button>
              </template>
              <Button :class="editorKey" data-upload-action="remove">Remove</Button>
            </form>
          </parts.UploadStatus>
          <div class="kf-editor-footer">
            <div><RichTextEditorStatus /><RichTextEditorCount /></div>
            <div>
              <parts.PreviewTrigger :class="editorKey" v-slot="{ state }">{{ state.pressed ? "Write" : "Preview" }}</parts.PreviewTrigger>
              <parts.ExpandTrigger :class="editorKey" v-slot="{ state }">{{ state.expanded ? "Collapse" : "Expand" }}</parts.ExpandTrigger>
              <slot name="footer-action" />
            </div>
          </div>
          <parts.FloatingToolbar :class="editorPanel">
            <RichTextEditorFloatingCommand value="bold" :class="cn(editorKey, 'kf-editor-bold')">B</RichTextEditorFloatingCommand>
            <RichTextEditorFloatingCommand value="italic" :class="cn(editorKey, 'kf-editor-italic')">I</RichTextEditorFloatingCommand>
            <RichTextEditorFloatingCommand value="link" :class="editorKey"><LinkGlyph /></RichTextEditorFloatingCommand>
          </parts.FloatingToolbar>
          <parts.SlashMenu :class="editorPanel" v-slot="{ state }">
            <RichTextEditorSlashItem v-for="choice in state.choices" :key="choice.id" :value="choice.id" :label="choice.label">{{ choice.label }}</RichTextEditorSlashItem>
            <p v-if="state.searchStatus" class="px-2 py-1.5">{{ state.searchStatus }}</p>
          </parts.SlashMenu>
          <parts.MentionList :class="editorPanel" v-slot="{ state }">
            <RichTextEditorMentionOption v-for="choice in state.choices" :key="choice.id" :value="choice.id" :label="choice.label">
              {{ choice.label }}<small v-if="choice.mention?.description">{{ choice.mention.description }}</small>
            </RichTextEditorMentionOption>
            <p v-if="state.searchStatus" class="px-2 py-1.5">{{ state.searchStatus }}</p>
          </parts.MentionList>
          <parts.TableMenu :class="editorPanel" v-slot="{ state }">
            <RichTextEditorSlashItem v-for="choice in state.choices" :key="choice.id" :value="choice.id" :label="choice.label">{{ choice.label }}</RichTextEditorSlashItem>
          </parts.TableMenu>
          <parts.LinkPopover :class="editorPanel" v-slot="{ state }">
            <form novalidate>
              <h3>{{ state.link ? "Edit link" : "Insert link" }}</h3>
              <label>Link address<input name="href" inputmode="url" :value="state.link?.href" required /></label>
              <label>Display text<input name="text" /></label>
              <p data-editor-form-error role="alert" />
              <div class="kf-editor-panel-actions">
                <Button v-if="state.link" :class="editorKey" data-editor-action="unlink">Remove link</Button>
                <Button :class="editorKey" data-editor-action="cancel">Cancel</Button>
                <Button type="submit" class="kf-editor-primary">Save link</Button>
              </div>
            </form>
          </parts.LinkPopover>
          <Dialog :open="scope.state.panel === 'image'" @open-change="(open, details) => !open && scope.state.dismissPanel(details.reason !== 'outside-press')">
            <DialogBackdrop />
            <DialogContent inline class="kf-editor-modal" :final-focus="scope.state.modalFinalFocus">
              <parts.ImageDialog v-slot="{ state }">
                <form novalidate>
                  <DialogTitle>{{ state.image ? "Edit image" : "Insert image" }}</DialogTitle>
                  <label>Image URL<input name="src" inputmode="url" :value="state.image?.src" /></label>
                  <label class="kf-editor-file">
                    <span>Image file</span>
                    <input class="sr-only" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" @change="showFileName" />
                    <span aria-hidden="true">Choose file</span>
                  </label>
                  <label>Alt text<input name="alt" :value="state.image?.alt" /></label>
                  <label class="kf-editor-check"><input type="checkbox" name="decorative" :checked="state.image?.alt === ''" />Decorative image</label>
                  <p data-editor-form-error role="alert" />
                  <div class="kf-editor-panel-actions">
                    <Button v-if="state.image" :class="editorKey" data-editor-action="removeImage">Remove image</Button>
                    <Button :class="editorKey" data-editor-action="cancel">Cancel</Button>
                    <Button type="submit" class="kf-editor-primary">{{ state.image ? "Save image" : "Insert image" }}</Button>
                  </div>
                </form>
              </parts.ImageDialog>
            </DialogContent>
          </Dialog>
          <AlertDialog :open="scope.state.panel === 'clear'" @open-change="open => !open && scope.state.dismissPanel(true)">
            <AlertDialogBackdrop />
            <AlertDialogContent inline class="kf-editor-modal" initial-focus="[data-editor-action=cancel]" :final-focus="scope.state.modalFinalFocus">
              <parts.ClearDialog>
                <form novalidate>
                  <AlertDialogTitle>Clear draft?</AlertDialogTitle>
                  <AlertDialogDescription>This replaces the current draft. You can undo the change in the editor.</AlertDialogDescription>
                  <div class="kf-editor-panel-actions">
                    <Button :class="editorKey" data-editor-action="cancel" autofocus>Cancel</Button>
                    <Button class="kf-editor-primary" data-editor-action="confirm-clear" data-agent-confirm="Replace or clear the current draft">Clear draft now</Button>
                  </div>
                </form>
              </parts.ClearDialog>
            </AlertDialogContent>
          </AlertDialog>
        </slot>
      </template>
    </parts.Root>
  </Speed>
</template>

<style>
[data-slot="rich-text-editor"] {
  color: var(--rich-text-editor-ink, var(--foreground));
  background: var(--rich-text-editor-surface, var(--background));
  border: 1px solid var(--border);
  border-radius: var(--rich-text-editor-radius, 12px);
  box-shadow: 0 1px 3px rgb(0 0 0 / .06);
  container: rich-text / inline-size;
  display: grid;
  inline-size: 100%;
  min-inline-size: 0;
  text-align: start;
}
[data-slot="rich-text-editor"][data-expanded] {
  position: fixed;
  z-index: 40;
  inset: max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
  inline-size: auto;
  align-content: start;
  overflow: auto;
  box-shadow: 0 0 0 100vmax color-mix(in oklab, var(--foreground) 20%, transparent);
}
[data-slot="rich-text-editor"][data-invalid] { border-color: var(--destructive); }
[data-slot="rich-text-editor"][data-disabled] { opacity: .65; }
.kf-editor-header, .kf-editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .375rem .75rem;
  padding: .625rem 1.125rem;
}
.kf-editor-header { grid-row: 1; border-block-end: 1px solid var(--border); }
.kf-editor-footer { border-block-start: 1px solid var(--border); }
.kf-editor-footer > div { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; }
.kf-editor-footer > div:last-child { margin-inline-start: auto; }
[data-slot="rich-text-editor-label"] { font-size: .875rem; font-weight: 600; }
[data-slot="rich-text-editor-description"], [data-slot="rich-text-editor-count"], [data-slot="rich-text-editor-status"] {
  font-size: .75rem;
  color: var(--rich-text-editor-muted-ink, var(--muted-foreground));
}
[data-slot="rich-text-editor-status"][data-save-state="saved"] { color: color-mix(in oklab, oklch(0.62 0.16 150), var(--foreground) 40%); }
[data-slot="rich-text-editor-status"][data-save-state="error"] { color: var(--destructive); }
.kf-editor-body { position: relative; min-inline-size: 0; }
[data-layout="composer"] > .kf-editor-body { grid-row: 2; }
[data-layout="composer"] > [data-slot="rich-text-editor-toolbar"] { grid-row: 3; }
[data-slot="rich-text-editor"][data-toolbar="sticky"] > [data-slot="rich-text-editor-toolbar"] {
  position: sticky; inset-block-start: 0; z-index: 2;
}
[data-slot="rich-text-editor-toolbar"],
[data-slot="rich-text-editor-floating-toolbar"] {
  display: flex;
  align-items: center;
  gap: .125rem;
  flex-wrap: wrap;
}
[data-slot="rich-text-editor-toolbar"] {
  border-block: 1px solid color-mix(in oklab, var(--border) 65%, transparent);
  background: var(--rich-text-editor-toolbar, color-mix(in oklab, var(--muted) 45%, var(--rich-text-editor-surface, var(--background))));
  padding: .25rem 1rem;
}
[data-slot="rich-text-editor-toolbar-group"] { display: inline-flex; gap: .125rem; align-items: center; }
[data-slot="rich-text-editor-separator"] { block-size: 1rem; border-inline-start: 1px solid var(--border); margin-inline: .25rem; }
.kf-editor-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 2rem;
  min-block-size: 2rem;
  padding: .25rem .5rem;
  border-radius: 7px;
  color: inherit;
  font-size: .8125rem;
  line-height: 1.3;
  white-space: nowrap;
}
.kf-editor-key:hover { background: color-mix(in oklab, var(--foreground) 7%, transparent); }
.kf-editor-key[aria-pressed="true"], .kf-editor-key[data-open], .kf-editor-key[data-mixed] {
  background: var(--background);
  box-shadow: 0 0 0 1px var(--border), 0 1px 2px rgb(0 0 0 / .08);
}
.kf-editor-key[data-mixed] { text-decoration: underline dotted; }
.kf-editor-key:focus-visible, .kf-editor-primary:focus-visible, .kf-editor-panel :is(input, button):focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.kf-editor-key:disabled { opacity: .5; }
.kf-editor-key[data-command="bold"], .kf-editor-bold { font-weight: 650; }
.kf-editor-key[data-command="italic"], .kf-editor-italic { font-style: italic; }
.kf-editor-key[data-command="underline"] { text-decoration: underline; }
.kf-editor-text {
  min-block-size: var(--rich-text-editor-min-height, 12rem);
  padding: 1.125rem;
  overflow-wrap: anywhere;
  font-size: .9375rem;
  line-height: 1.65;
}
[data-layout="document"] .kf-editor-text {
  max-inline-size: calc(var(--rich-text-editor-measure, 64ch) + 2.25rem);
  margin-inline: auto;
}
[data-slot="rich-text-editor-editable"] { outline: none; white-space: pre-wrap; }
[data-slot="rich-text-editor-editable"]:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 4px;
  border-radius: 3px;
}
.kf-editor-text ::selection { background: var(--rich-text-editor-selection, var(--accent)); }
.kf-editor-text :is(p, blockquote, ul, ol, pre, figure, hr, [data-slot="rich-text-editor-table-scroll"]) { margin-block: 0 .8em; }
.kf-editor-text :is(p, ul, ol, blockquote, pre, figure, hr):last-child { margin-block-end: 0; }
.kf-editor-text :is(h1, h2, h3, h4, h5, h6) { margin-block: .8em .35em; font-weight: 650; line-height: 1.2; letter-spacing: -.025em; }
.kf-editor-text h1 { font-size: clamp(1.625rem, 6cqi, 2.15rem); }
.kf-editor-text h2 { font-size: 1.375rem; }
.kf-editor-text h3 { font-size: 1.125rem; }
.kf-editor-text :is(h4, h5, h6) { font-size: 1rem; }
.kf-editor-text ol { list-style: decimal; padding-inline-start: 1.4em; }
.kf-editor-text ul { list-style: disc; padding-inline-start: 1.4em; }
.kf-editor-text li p { margin-block-end: .2em; }
.kf-editor-text li[data-slot="rich-text-editor-task-item"] { list-style: none; }
.kf-editor-text input[type="checkbox"] { margin-inline-end: .5rem; accent-color: var(--primary); }
.kf-editor-text blockquote { border-inline-start: 2px solid var(--border); padding-inline-start: .875rem; }
.kf-editor-text a { text-decoration: underline; text-underline-offset: .16em; }
.kf-editor-text pre { padding: .75rem; border-radius: 8px; background: var(--muted); overflow: auto; white-space: pre; }
.kf-editor-text code { font-size: .9em; }
.kf-editor-text :not(pre) > code { background: var(--muted); border-radius: .25em; padding: .08em .3em; }
.kf-editor-text img { max-inline-size: 100%; block-size: auto; border-radius: 8px; }
.kf-editor-text [data-slot="rich-text-editor-mention"] { background: var(--accent); border-radius: .3em; padding-inline: .22em; }
.kf-editor-text :is(.tableWrapper, [data-slot="rich-text-editor-table-scroll"]) { overflow-x: auto; }
.kf-editor-text table { border-collapse: collapse; min-inline-size: max(100%, 25rem); }
.kf-editor-text :is(td, th) { border: 1px solid var(--border); padding: .4rem .65rem; min-inline-size: 6rem; vertical-align: top; }
.kf-editor-text th { background: var(--muted); text-align: start; font-weight: 600; }
.kf-editor-text .selectedCell, .kf-editor-text .ProseMirror-selectednode { outline: 2px solid var(--ring); outline-offset: -2px; }
[data-slot="rich-text-editor-placeholder"] {
  position: absolute;
  inset-block-start: 1.125rem;
  inset-inline-start: 1.125rem;
  pointer-events: none;
  color: var(--rich-text-editor-muted-ink, var(--muted-foreground));
  font-size: .9375rem;
  line-height: 1.65;
}
.kf-editor-panel {
  z-index: 45;
  color: var(--popover-foreground);
  background: var(--popover);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 12px 32px -8px rgb(0 0 0 / .22), 0 2px 5px rgb(0 0 0 / .07);
  max-inline-size: min(var(--available-width, 100vw), calc(100vw - 1.25rem), 23rem);
  max-block-size: min(var(--available-height, 19rem), 19rem);
  overflow: auto;
  padding: .3rem;
}
.kf-editor-panel:focus-visible { outline: 2px solid var(--ring); outline-offset: 1px; }
.kf-editor-panel[data-slot="rich-text-editor-floating-toolbar"] { overflow: visible; padding: .2rem; }
.kf-editor-panel :is([role="option"], [role="menuitem"]) {
  display: grid;
  cursor: default;
  min-inline-size: 10rem;
  min-block-size: 2rem;
  align-content: center;
  padding: .375rem .625rem;
  border-radius: 7px;
  font-size: .8125rem;
  line-height: 1.3;
}
.kf-editor-panel [data-highlighted] { background: var(--accent); }
:is(.kf-editor-panel, .kf-editor-modal) input:not([type="checkbox"], [type="file"]) {
  display: block;
  inline-size: 100%;
  min-block-size: 2.25rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: .25rem .5rem;
  color: var(--foreground);
  background: var(--background);
}
:is(.kf-editor-panel, .kf-editor-modal) form { display: grid; gap: .65rem; padding: .55rem; min-inline-size: min(17rem, 73vw); }
:is(.kf-editor-panel, .kf-editor-modal) label { display: grid; gap: .25rem; font-size: .8125rem; }
:is(.kf-editor-panel, .kf-editor-modal) label:has(input[type="checkbox"]) { display: flex; }
.kf-editor-panel h3 { font-size: .9375rem; font-weight: 650; margin: 0; }
.kf-editor-panel :is(p, small) { font-size: .75rem; color: var(--muted-foreground); }
:is(.kf-editor-panel, .kf-editor-modal) [data-editor-form-error]:empty { display: none; }
.kf-editor-panel-actions { display: flex; justify-content: end; gap: .375rem; flex-wrap: wrap; }
[data-slot="rich-text-editor"] .kf-editor-modal { z-index: 50; }
:is(.kf-editor-text, .kf-editor-modal, .kf-editor-upload-row) input[type="checkbox"] {
  appearance: none;
  inline-size: 1rem;
  block-size: 1rem;
  vertical-align: text-bottom;
  border: 1px solid var(--border);
  border-radius: .25rem;
  background: var(--background);
}
:is(.kf-editor-text, .kf-editor-modal, .kf-editor-upload-row) input[type="checkbox"]:checked {
  background: var(--primary);
  border-color: var(--primary);
}
:is(.kf-editor-text, .kf-editor-modal, .kf-editor-upload-row) input[type="checkbox"]:checked::after {
  display: block;
  content: "";
  inline-size: .55rem;
  block-size: .3rem;
  margin: .15rem auto;
  border: solid var(--primary-foreground);
  border-width: 0 0 2px 2px;
  rotate: -45deg;
}
.kf-editor-file { cursor: pointer; }
.kf-editor-file > span:last-child {
  justify-self: start;
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: .35rem .65rem;
}
.kf-editor-file:hover > span:last-child { background: var(--accent); }
.kf-editor-file:focus-within > span:last-child { outline: 2px solid var(--ring); outline-offset: 2px; }
.kf-editor-primary {
  min-block-size: 2rem;
  border-radius: 8px;
  padding-inline: .7rem;
  background: var(--primary);
  color: var(--primary-foreground);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .15), 0 1px 2px rgb(0 0 0 / .25);
  font-size: .8125rem;
  font-weight: 500;
}
.kf-editor-primary:hover { background: color-mix(in oklab, var(--primary) 90%, var(--primary-foreground)); }
.kf-editor-upload-row {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem .65rem;
  align-items: center;
  border-block-start: 1px solid var(--border);
  padding: .5rem 1.125rem;
  font-size: .8125rem;
}
.kf-editor-upload-row input:not([type="checkbox"]) { min-inline-size: 0; border: 1px solid var(--border); border-radius: 6px; padding: .25rem .4rem; }
@container rich-text (max-width: 28rem) {
  .kf-editor-header, .kf-editor-footer { padding-inline: .75rem; }
  .kf-editor-text { padding-inline: .875rem; }
  [data-slot="rich-text-editor-placeholder"] { inset-inline-start: .875rem; }
  [data-slot="rich-text-editor-toolbar"] { padding-inline: .5rem; }
  [data-slot="rich-text-editor-toolbar"] .kf-editor-key { min-inline-size: 2.5rem; min-block-size: 2.75rem; }
  .kf-editor-footer { gap: .375rem; }
  .kf-editor-footer > div:last-child { margin-inline-start: 0; }
}
@media (pointer: coarse) {
  .kf-editor-key, .kf-editor-primary, .kf-editor-panel :is([role="option"], [role="menuitem"]) { min-block-size: 2.75rem; }
}
@media (forced-colors: active) {
  .kf-editor-key[aria-pressed="true"], .kf-editor-panel [data-highlighted] { outline: 1px solid Highlight; }
}
</style>
