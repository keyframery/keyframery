<script lang="ts">
  import { Paperclip } from "@lucide/svelte"

  import { FileInput, FileInputDropzone, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "$lib/components/keyframery/file-input"

  import { useFileSize } from "./files-strings"
  import { useT } from "./i18n"
  import { icon } from "./kit"

  let { files, onChange, compact = false, maxFiles = 5 }: {
    files: File[]
    onChange: (files: File[]) => void
    compact?: boolean
    maxFiles?: number
  } = $props()

  const t = useT()
  const formatFileSize = useFileSize()
  let error = $state(false)
</script>

<FileInput
  name="attachments"
  multiple
  value={files}
  {maxFiles}
  maxSize={2 * 1024 * 1024}
  onValueChange={(next) => { onChange(next); error = false }}
  onReject={() => { error = true }}
  class="min-w-0 min-h-0 gap-2"
>
  <FileInputDropzone class={compact ? "flex-row justify-start gap-2 px-2 py-1.5 [--file-input-radius:9px]" : "flex-row justify-between gap-2 px-3 py-2.5"}>
    <span class={compact ? "sr-only" : "text-xs text-muted-foreground"}>{t("Drop files here or browse")}</span>
    <FileInputTrigger class="h-7 max-w-full"><Paperclip {...icon} />{t("Add files")}</FileInputTrigger>
  </FileInputDropzone>
  {#if files.length > 0}
    <FileInputList aria-label={t("Add files")} class="max-h-32 overflow-auto">
      <FileInputItem>
        {#snippet children({ file })}
          <Paperclip {...icon} class="shrink-0 text-muted-foreground" />
          <span class="min-w-0 flex-1 truncate text-xs" dir="auto">{file.name}</span>
          <bdi class="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</bdi>
          <FileInputItemRemove aria-label={t("Remove file") + ": " + file.name} />
        {/snippet}
      </FileInputItem>
    </FileInputList>
  {/if}
  {#if error}<p role="alert" class="text-xs text-destructive">{t("Choose up to 5 files, 2 MB each.")}</p>{/if}
</FileInput>
