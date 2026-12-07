<script lang="ts">
  import { onDestroy } from "svelte"

  import { FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "$lib/components/keyframery/file-input"
  import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "$lib/components/keyframery/progress"

  import type { Folder } from "./data"
  import FileForm from "./files-form.svelte"
  import { useFileSize, useFilesText } from "./files-strings"
  import { localeForLanguage } from "./format"
  import { useT } from "./i18n"
  import { FILE_SIZE_LIMIT, useStore } from "./store.svelte"

  let { folder, available, onClose }: { folder?: Folder; available: number; onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  const f = useFilesText()
  const formatFileSize = useFileSize()
  let files = $state.raw<File[]>([])
  let error = $state("")
  let progress = $state<number | null>(null)
  let open = true
  onDestroy(() => { open = false })

  let totalBytes = $derived(files.reduce((total, file) => total + file.size, 0))
  let tooLarge = $derived(totalBytes > Math.max(available, 0))
  let pending = $derived(progress !== null)

  /* Use one store action per file. The store owns each successfully committed object URL. */
  async function upload() {
    if (pending || tooLarge || !files.length) return
    const batch = files
    const bytes = totalBytes
    const folderId = folder?.id
    error = ""
    progress = 0
    let uploaded = 0
    try {
      for (const file of batch) {
        if (!open) return
        const url = URL.createObjectURL(file)
        try {
          store.actions.uploadFile({ name: file.name, type: file.type, size: file.size, folderId, url })
        } catch (failure) {
          URL.revokeObjectURL(url)
          throw failure
        }
        uploaded += file.size
        files = files.filter((candidate) => candidate !== file)
        progress = bytes ? uploaded / bytes * 100 : 100
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      }
      if (open) onClose()
    } catch (failure) {
      if (!open) return
      const message = failure instanceof Error ? failure.message : ""
      error = message === "There is not enough workspace storage for this upload." ? f(message) : f("Could not read the file. Try again.")
    } finally {
      if (open) progress = null
    }
  }
</script>

<FileForm title={f("Upload files")} description={folder?.name ?? f("Workspace files")} verb={f("Upload")} disabled={!files.length || tooLarge} {pending} {onClose} onSave={() => void upload()}>
  <FileInput multiple name="workspace-files" maxSize={FILE_SIZE_LIMIT} value={files} disabled={pending}
    onValueChange={(next) => { files = next; error = "" }}
    onReject={() => { error = f("Some files could not be added. Choose files up to 25 MB each.") }}
  >
    <FileInputDropzone>
      <FileInputDropzoneIcon />
      <p class="font-medium">{f("Drop files here")}</p>
      <p class="mb-2 text-xs text-muted-foreground">{f("Up to 25 MB per file.")}</p>
      <FileInputTrigger>{t("Browse files")}</FileInputTrigger>
    </FileInputDropzone>
    <FileInputList aria-label={f("Selected files")} class="max-h-40 overflow-auto">
      <FileInputItem>
        {#snippet children({ file })}
          <bdi class="min-w-0 flex-1 truncate font-medium">{file.name}</bdi>
          <bdi class="text-xs text-muted-foreground">{formatFileSize(file.size)}</bdi>
          <FileInputItemRemove aria-label={t("Remove file")} />
        {/snippet}
      </FileInputItem>
    </FileInputList>
  </FileInput>
  {#if progress !== null}
    <Progress value={progress} locale={localeForLanguage(t.language)} class="[--progress-fill:var(--chart-1)]">
      <ProgressLabel>{f("Uploading")}</ProgressLabel>
      <ProgressValue />
      <ProgressTrack><ProgressIndicator /></ProgressTrack>
    </Progress>
  {/if}
  {#if tooLarge || error}
    <p role="alert" class="text-sm text-destructive">{tooLarge ? f("There is not enough workspace storage for this upload.") : error}</p>
  {/if}
</FileForm>
