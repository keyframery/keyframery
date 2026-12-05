<script lang="ts">
  import { Button } from "@ui-sdk/svelte/button"
  import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "$lib/components/keyframery/dialog"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from "$lib/components/keyframery/alert-dialog"
  import type { Snippet } from "svelte"
  import { cn } from "$lib/utils"
  import {
    RichTextEditorClearDialog, RichTextEditorCommand, RichTextEditorCount, RichTextEditorDescription,
    RichTextEditorExpandTrigger, RichTextEditorFloatingCommand, RichTextEditorFloatingToolbar,
    RichTextEditorImageDialog, RichTextEditorLabel, RichTextEditorLinkPopover,
    RichTextEditorMentionList, RichTextEditorMentionOption, RichTextEditorPlaceholder,
    RichTextEditorPreview, RichTextEditorPreviewTrigger, RichTextEditorSlashItem,
    RichTextEditorSlashMenu, RichTextEditorStatus, RichTextEditorTableMenu, RichTextEditorToolbar,
    RichTextEditorUploadStatus, RichTextEditorViewport,
  } from "./index"
  import { commandMotion, panelMotion } from "./parts"

  let { label, subtitle, footerAction, panel: activePanel, dismissPanel, modalFinalFocus }: {
    label: string
    subtitle?: string
    footerAction?: Snippet
    panel: string | null
    dismissPanel(restoreFocus?: boolean): void
    modalFinalFocus(): HTMLElement | undefined
  } = $props()
  const key = cn("kf-editor-key", commandMotion)
  const panel = cn("kf-editor-panel", panelMotion)
</script>

{#snippet linkGlyph()}
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 13a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7M14 11a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7" />
  </svg>
{/snippet}

<div class="kf-editor-header">
  <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
    <RichTextEditorLabel>{label}</RichTextEditorLabel>
    {#if subtitle}<RichTextEditorDescription>{subtitle}</RichTextEditorDescription>{/if}
  </div>
</div>

<RichTextEditorToolbar>
  {#snippet children({ tools })}
    {#each tools as tool (tool.id)}
      <RichTextEditorCommand value={tool.id}>
        {#if tool.id === "link"}{@render linkGlyph()}{:else}{tool.glyph ?? tool.label}{/if}
      </RichTextEditorCommand>
    {/each}
  {/snippet}
</RichTextEditorToolbar>

<div class="kf-editor-body">
  <RichTextEditorViewport />
  <RichTextEditorPlaceholder />
  <RichTextEditorPreview />
</div>

<RichTextEditorUploadStatus>
  {#snippet children({ uploads })}
    {#each uploads as upload (upload.id)}
      <form class="kf-editor-upload-row" data-upload-id={upload.id} data-upload-state={upload.state}>
        <input type="hidden" name="id" value={upload.id} />
        <span>{upload.name}</span>
        {#if upload.state === "needs-alt"}
          <input name="alt" aria-label="Alt text" />
          <label class="flex gap-1"><input type="checkbox" name="decorative" />Decorative image</label>
          <Button type="submit" class={key}>Upload image</Button>
        {/if}
        {#if upload.state === "uploading"}
          <progress aria-label="Image upload progress" value={upload.progress} max={1}></progress>
        {/if}
        {#if upload.state === "error"}
          <span>Upload failed</span><Button class={key} data-upload-action="retry">Retry</Button>
        {/if}
        <Button class={key} data-upload-action="remove">Remove</Button>
      </form>
    {/each}
  {/snippet}
</RichTextEditorUploadStatus>

<div class="kf-editor-footer">
  <div><RichTextEditorStatus /><RichTextEditorCount /></div>
  <div>
    <RichTextEditorPreviewTrigger>
      {#snippet children(state)}{state.pressed ? "Write" : "Preview"}{/snippet}
    </RichTextEditorPreviewTrigger>
    <RichTextEditorExpandTrigger>
      {#snippet children(state)}{state.expanded ? "Collapse" : "Expand"}{/snippet}
    </RichTextEditorExpandTrigger>
    {@render footerAction?.()}
  </div>
</div>

<RichTextEditorFloatingToolbar class={panel}>
  <RichTextEditorFloatingCommand value="bold" class={cn(key, "kf-editor-bold")}>B</RichTextEditorFloatingCommand>
  <RichTextEditorFloatingCommand value="italic" class={cn(key, "kf-editor-italic")}>I</RichTextEditorFloatingCommand>
  <RichTextEditorFloatingCommand value="link" class={key}>{@render linkGlyph()}</RichTextEditorFloatingCommand>
</RichTextEditorFloatingToolbar>

<RichTextEditorSlashMenu class={panel}>
  {#snippet children({ choices, searchStatus })}
    {#each choices as choice (choice.id)}
      <RichTextEditorSlashItem value={choice.id} label={choice.label}>{choice.label}</RichTextEditorSlashItem>
    {/each}
    {#if searchStatus}<p class="px-2 py-1.5">{searchStatus}</p>{/if}
  {/snippet}
</RichTextEditorSlashMenu>

<RichTextEditorMentionList class={panel}>
  {#snippet children({ choices, searchStatus })}
    {#each choices as choice (choice.id)}
      <RichTextEditorMentionOption value={choice.id} label={choice.label}>
        {choice.label}
        {#if choice.mention?.description}<small>{choice.mention.description}</small>{/if}
      </RichTextEditorMentionOption>
    {/each}
    {#if searchStatus}<p class="px-2 py-1.5">{searchStatus}</p>{/if}
  {/snippet}
</RichTextEditorMentionList>

<RichTextEditorTableMenu class={panel}>
  {#snippet children({ choices })}
    {#each choices as choice (choice.id)}
      <RichTextEditorSlashItem value={choice.id} label={choice.label}>{choice.label}</RichTextEditorSlashItem>
    {/each}
  {/snippet}
</RichTextEditorTableMenu>

<RichTextEditorLinkPopover class={panel}>
  {#snippet children({ link })}
    <form novalidate>
      <h3>{link ? "Edit link" : "Insert link"}</h3>
      <label>Link address<input name="href" inputmode="url" value={link?.href} required /></label>
      <label>Display text<input name="text" /></label>
      <p data-editor-form-error role="alert"></p>
      <div class="kf-editor-panel-actions">
        {#if link}<Button class={key} data-editor-action="unlink">Remove link</Button>{/if}
        <Button class={key} data-editor-action="cancel">Cancel</Button>
        <Button type="submit" class="kf-editor-primary">Save link</Button>
      </div>
    </form>
  {/snippet}
</RichTextEditorLinkPopover>

<Dialog open={activePanel === "image"} onOpenChange={(open, details) => { if (!open) dismissPanel(details.reason !== "outside-press") }}>
  <DialogBackdrop />
  <DialogContent inline class="kf-editor-modal" finalFocus={modalFinalFocus}>
    <RichTextEditorImageDialog>
      {#snippet children({ image })}
        <form novalidate>
          <DialogTitle>{image ? "Edit image" : "Insert image"}</DialogTitle>
          <label>Image URL<input name="src" inputmode="url" value={image?.src} /></label>
          <label class="kf-editor-file">
            <span>Image file</span>
            <input class="sr-only" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif"
              onchange={event => {
                const label = event.currentTarget.nextElementSibling
                if (label) label.textContent = event.currentTarget.files?.[0]?.name ?? "Choose file"
              }}
            />
            <span aria-hidden="true">Choose file</span>
          </label>
          <label>Alt text<input name="alt" value={image?.alt} /></label>
          <label><input type="checkbox" name="decorative" checked={image?.alt === ""} />Decorative image</label>
          <p data-editor-form-error role="alert"></p>
          <div class="kf-editor-panel-actions">
            {#if image}<Button class={key} data-editor-action="removeImage">Remove image</Button>{/if}
            <Button class={key} data-editor-action="cancel">Cancel</Button>
            <Button type="submit" class="kf-editor-primary">{image ? "Save image" : "Insert image"}</Button>
          </div>
        </form>
      {/snippet}
    </RichTextEditorImageDialog>
  </DialogContent>
</Dialog>

<AlertDialog open={activePanel === "clear"} onOpenChange={open => { if (!open) dismissPanel(true) }}>
  <AlertDialogBackdrop />
  <AlertDialogContent inline class="kf-editor-modal" initialFocus="[data-editor-action=cancel]" finalFocus={modalFinalFocus}>
    <RichTextEditorClearDialog>
      <form novalidate>
        <AlertDialogTitle>Clear draft?</AlertDialogTitle>
        <AlertDialogDescription>This replaces the current draft. You can undo the change in the editor.</AlertDialogDescription>
        <div class="kf-editor-panel-actions">
          <Button class={key} data-editor-action="cancel">Cancel</Button>
          <Button class="kf-editor-primary" data-editor-action="confirm-clear" data-agent-confirm="Replace or clear the current draft">Clear draft now</Button>
        </div>
      </form>
    </RichTextEditorClearDialog>
  </AlertDialogContent>
</AlertDialog>
