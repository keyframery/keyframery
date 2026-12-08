<script lang="ts">
  import { Image, X } from "@lucide/svelte"
  import { Button as Key } from "@ui-sdk/svelte/button"
  import { Button } from "$lib/components/keyframery/button"
  import { Input } from "$lib/components/keyframery/input"
  import { RichTextEditorUploadStatus } from "./index"
  import { iconKey, key, type LabelFor } from "./editor-ui"
  import DecorativeField from "./editor-decorative-field.svelte"

  let { labelFor }: { labelFor: LabelFor } = $props()
</script>

<RichTextEditorUploadStatus>
  {#snippet children({ uploads })}
    {#each uploads as upload (upload.id)}
      <form class="kf-editor-upload-row" data-upload-id={upload.id} data-upload-state={upload.state}>
        <input type="hidden" name="id" value={upload.id} />
        <span class="kf-editor-upload-name"><Image size={16} strokeWidth={1.5} aria-hidden="true" />{upload.name}</span>
        {#if upload.state === "needs-alt"}
          <Input name="alt" aria-label={labelFor("altText", "Alt text")} placeholder={labelFor("altText", "Alt text")} />
          <DecorativeField label={labelFor("decorativeImage", "Decorative image")} />
          <Button type="submit" size="sm" variant="primary">{labelFor("uploadImage", "Upload image")}</Button>
        {/if}
        {#if upload.state === "uploading"}
          {@const progress = Math.round(upload.progress * 100)}
          <span class="kf-editor-upload-progress" role="progressbar" aria-label={labelFor("uploadProgress", "Image upload progress")}
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <span style:inline-size={`${progress}%`}></span>
          </span>
        {/if}
        {#if upload.state === "error"}
          <span class="kf-editor-upload-error">{labelFor("uploadFailed", "Upload failed")}</span>
          <Key type="button" class={key} data-upload-action="retry">{labelFor("retry", "Retry")}</Key>
        {/if}
        <Key type="button" class={iconKey} aria-label={labelFor("removeUpload", "Remove upload")} data-upload-action="remove">
          <X size={16} strokeWidth={1.5} aria-hidden="true" />
        </Key>
      </form>
    {/each}
  {/snippet}
</RichTextEditorUploadStatus>
