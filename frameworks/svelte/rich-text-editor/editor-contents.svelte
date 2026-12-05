<script lang="ts">
  import type { Snippet } from "svelte"
  import {
    RichTextEditorCount, RichTextEditorDescription, RichTextEditorFloatingToolbar, RichTextEditorLabel,
    RichTextEditorPlaceholder, RichTextEditorPreview, RichTextEditorStatus, RichTextEditorToolbar, RichTextEditorViewport,
  } from "./index"
  import { panel, type EditorPanels } from "./editor-ui"
  import EditorContext from "./editor-context.svelte"
  import EditorFind from "./editor-find.svelte"
  import EditorForms from "./editor-forms.svelte"
  import EditorMenus from "./editor-menus.svelte"
  import EditorRail from "./editor-rail.svelte"
  import EditorUploads from "./editor-uploads.svelte"

  let {
    label, subtitle, footerAction, layout, counts, onRetrySave, activePanel, dismissPanel, modalFinalFocus, labelFor,
    hasUpload, setCodeLanguage, locale, maxLength,
  }: EditorPanels & {
    label: string
    subtitle?: string
    footerAction?: Snippet
    layout: "document" | "composer"
    counts: "both" | "none" | "words" | "characters"
    onRetrySave?: () => void
    setCodeLanguage: (language: string) => void
    locale?: string
    maxLength?: number
  } = $props()
</script>

{#snippet toolbar()}
  <RichTextEditorToolbar>
    {#snippet children({ tools, blockLabel, textColor, alignment })}
      <EditorRail {tools} {blockLabel} {textColor} {alignment} />
    {/snippet}
  </RichTextEditorToolbar>
{/snippet}

<RichTextEditorLabel class="sr-only">{label}</RichTextEditorLabel>
{#if layout === "document"}{@render toolbar()}{/if}
<div class="kf-editor-body">
  {#if subtitle}
    <RichTextEditorDescription class="kf-editor-description"><span>{subtitle}</span></RichTextEditorDescription>
  {/if}
  <RichTextEditorViewport />
  <RichTextEditorPlaceholder />
  <RichTextEditorPreview />
  <EditorContext {labelFor} {setCodeLanguage} />
</div>
<EditorUploads {labelFor} />
{#if layout === "composer"}
  <div class="kf-editor-composer-row" data-editor-composer-row="">{@render toolbar()}{@render footerAction?.()}</div>
{/if}
{#if counts !== "none"}
  <div class="kf-editor-footer" data-editor-footer="">
    <RichTextEditorCount {labelFor} {locale} {maxLength} />
    <div class="kf-editor-footer-end">
      <RichTextEditorStatus {labelFor} {onRetrySave} />
      {#if layout === "document"}{@render footerAction?.()}{/if}
    </div>
  </div>
{/if}
<RichTextEditorFloatingToolbar class={panel}>
  {#snippet children({ tools, blockLabel, textColor, alignment })}
    <EditorRail {tools} {blockLabel} {textColor} {alignment} floating />
  {/snippet}
</RichTextEditorFloatingToolbar>
<EditorMenus {labelFor} {activePanel} />
<EditorForms {activePanel} {dismissPanel} {modalFinalFocus} {labelFor} {hasUpload} />
<EditorFind {labelFor} />
