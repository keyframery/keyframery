<script lang="ts">
  import { Copy, ExternalLink, Unlink2, Upload } from "@lucide/svelte"
  import { Button as Key } from "@ui-sdk/svelte/button"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Select, SelectContent, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { cn } from "$lib/utils"
  import { RichTextEditorClearDialog, RichTextEditorImageDialog, RichTextEditorLinkPopover } from "./index"
  import { iconKey, key, panel, type EditorPanels } from "./editor-ui"
  import EditorTooltip from "./editor-tooltip.svelte"
  import Field from "./editor-field.svelte"
  import DecorativeField from "./editor-decorative-field.svelte"

  let { activePanel, dismissPanel, modalFinalFocus, labelFor, hasUpload }: EditorPanels = $props()
  const fileId = $props.id()
  let fileInput = $state<HTMLInputElement>()
  const linkActions = [
    ["open-link", "openLink", "Open link", ExternalLink],
    ["copy-link", "copyLink", "Copy link", Copy],
    ["unlink", "removeLink", "Remove link", Unlink2],
  ] as const
</script>

<RichTextEditorLinkPopover class={panel}>
  {#snippet children({ link })}
    <form class="kf-editor-form" novalidate>
      <p class="kf-editor-panel-title">{link ? labelFor("editLink", "Edit link") : labelFor("insertLink", "Insert link")}</p>
      <Field label={labelFor("linkAddress", "Link address")} name="href" inputmode="url" defaultValue={link?.href} />
      <Field label={labelFor("displayText", "Display text")} name="text" />
      <p data-editor-form-error role="alert"></p>
      <div class="kf-editor-panel-actions">
        {#if link}
          <div class="kf-editor-link-actions">
            {#each linkActions as [action, label, fallback, Icon] (action)}
              <EditorTooltip label={labelFor(label, fallback)}>
                {#snippet trigger(props)}
                  <Key {...props} type="button" class={cn(typeof props.class === "string" && props.class, iconKey)}
                    data-slot="button" data-editor-action={action} aria-label={labelFor(label, fallback)}>
                    <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                  </Key>
                {/snippet}
              </EditorTooltip>
            {/each}
          </div>
        {/if}
        <Key type="button" class={key} data-editor-action="cancel">{labelFor("cancel", "Cancel")}</Key>
        <Button type="submit" size="sm" variant="primary">{labelFor("saveLink", "Save link")}</Button>
      </div>
    </form>
  {/snippet}
</RichTextEditorLinkPopover>

<Dialog open={activePanel === "image"} onOpenChange={(open, details) => {
  if (!open) dismissPanel(details.reason !== "outside-press")
}}>
  <DialogBackdrop />
  <DialogContent inline class="kf-editor-modal" finalFocus={modalFinalFocus}>
    <RichTextEditorImageDialog>
      {#snippet children({ image })}
        <form class="kf-editor-form" novalidate>
          <DialogTitle>{image ? labelFor("editImage", "Edit image") : labelFor("insertImage", "Insert image")}</DialogTitle>
          <Field label={labelFor("imageUrl", "Image URL")} name="src" inputmode="url" defaultValue={image?.src} />
          {#if hasUpload && !image}
            <div class="kf-editor-file">
              <input bind:this={fileInput} id={fileId} class="sr-only" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" tabindex={-1} />
              <Button type="button" size="sm" class={key} onclick={() => fileInput?.click()}>
                <Upload size={16} strokeWidth={1.5} aria-hidden="true" />
                {labelFor("chooseFile", "Choose file")}
              </Button>
              <span class="kf-editor-file-name" data-editor-file-name aria-live="polite"></span>
            </div>
          {/if}
          <Field label={labelFor("altText", "Alt text")} name="alt" defaultValue={image?.alt} />
          <DecorativeField label={labelFor("decorativeImage", "Decorative image")} defaultChecked={image?.alt === ""} />
          {#if image}
            <div class="kf-editor-form-columns">
              <Field label={labelFor("imageWidth", "Width (px)")} name="width" inputmode="numeric" defaultValue={image.width?.toString()} />
              <div class="kf-editor-field">
                <span>{labelFor("alignment", "Alignment")}</span>
                <Select name="align" defaultValue={image.align || "start"} presentation="popover"
                  items={[
                    { value: "start", label: labelFor("align-start", "Start") },
                    { value: "center", label: labelFor("align-center", "Center") },
                    { value: "end", label: labelFor("align-end", "End") },
                  ]}>
                  <SelectTrigger aria-label={labelFor("alignment", "Alignment")}><SelectValue /></SelectTrigger>
                  <SelectContent />
                </Select>
              </div>
            </div>
          {/if}
          <p data-editor-form-error role="alert"></p>
          <div class="kf-editor-panel-actions">
            {#if image}
              <Key type="button" class={cn(key, "kf-editor-remove")} data-editor-action="removeImage">{labelFor("removeImage", "Remove image")}</Key>
            {/if}
            <Key type="button" class={key} data-editor-action="cancel">{labelFor("cancel", "Cancel")}</Key>
            <Button type="submit" size="sm" variant="primary">{image ? labelFor("saveImage", "Save image") : labelFor("insertImage", "Insert image")}</Button>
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
      <div class="kf-editor-form">
        <AlertDialogTitle>{labelFor("clearDraftQuestion", "Clear draft?")}</AlertDialogTitle>
        <AlertDialogDescription>{labelFor("clearDraftDescription", "This replaces the current draft. You can undo the change in the editor.")}</AlertDialogDescription>
        <div class="kf-editor-panel-actions">
          <Key class={key} type="button" data-editor-action="cancel">{labelFor("cancel", "Cancel")}</Key>
          <Button size="sm" variant="primary" type="button" data-editor-action="confirm-clear" data-agent-confirm={labelFor("confirmClear", "Replace or clear the current draft")}>
            {labelFor("clearDraftNow", "Clear draft now")}
          </Button>
        </div>
      </div>
    </RichTextEditorClearDialog>
  </AlertDialogContent>
</AlertDialog>
