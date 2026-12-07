<script lang="ts">
  import { Download, FileText, Paperclip, X } from "@lucide/svelte"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { FileInput, FileInputDropzone, FileInputTrigger } from "$lib/components/keyframery/file-input"

  import type { Attachment, Task } from "./data"
  import { useFileSize, useFilesText } from "./files-strings"
  import { count } from "./format"
  import { useLanguage } from "./i18n"
  import { icon, InlineLink } from "./kit"
  import { ATTACHMENT_SIZE_LIMIT, ATTACHMENTS_PER_TASK, can, localUrl, toaster, useStore } from "./store.svelte"
  import { useTaskText } from "./tasks-strings"

  let { task, writable }: { task: Task; writable: boolean } = $props()
  const store = useStore()
  const taskText = useTaskText()
  const fileText = useFilesText()
  const size = useFileSize()
  const language = useLanguage()
  let removing = $state<Attachment | null>(null)
  let files = $state.raw<File[]>([])
  let uploadError = $state<string | null>(null)
  let slots = $derived(Math.max(0, ATTACHMENTS_PER_TASK - task.attachments.length))

  function clear() {
    files = []
    uploadError = null
  }

  function attach() {
    if (!files.length || files.length > slots) return
    const additions = files.map((file) => ({ id: crypto.randomUUID(), name: file.name, type: file.type, size: file.size, url: URL.createObjectURL(file) }))
    try {
      store.actions.updateTask(task.id, { attachments: [...task.attachments, ...additions] })
      clear()
    } catch (error) {
      additions.forEach((attachment) => URL.revokeObjectURL(attachment.url))
      toaster.error(error instanceof Error && error.message === "There is not enough workspace storage for this upload."
        ? fileText(error.message) : taskText("Could not attach files."))
    }
  }

  function remove() {
    if (!removing) return
    store.actions.removeTaskAttachment(task.id, removing.id)
    removing = null
  }
</script>

{#if task.attachments.length}
  <ul class="divide-y divide-border rounded-xl border border-border">
    {#each task.attachments as attachment (attachment.id)}
      {@const url = localUrl(attachment.url)}
      <li class="flex min-w-0 items-center gap-3 px-3 py-2">
        <FileText {...icon} class="shrink-0 text-muted-foreground" />
        <div class="min-w-0 flex-1">
          {#if attachment.fileId && can(store.state, "files:read")}
            <InlineLink class="max-w-full truncate" to={`/files/${encodeURIComponent(attachment.fileId)}`}>{attachment.name}</InlineLink>
          {:else}
            <p class="truncate font-medium" dir="auto" title={attachment.name}>{attachment.name}</p>
          {/if}
          <p class="text-xs text-muted-foreground">{size(attachment.size)}</p>
        </div>
        {#if url}
          <Button variant="ghost" size="icon-sm" aria-label={taskText("Download {name}", { name: attachment.name })}>
            {#snippet render({ props })}<a {...props} href={url} download={attachment.name}><Download {...icon} /></a>{/snippet}
          </Button>
        {/if}
        {#if writable}
          <Button variant="ghost" size="icon-sm" aria-label={taskText("Remove {name}", { name: attachment.name })} onclick={() => (removing = attachment)}><X {...icon} /></Button>
        {/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="text-muted-foreground">{taskText("No attachments yet")}</p>
{/if}
{#if writable && slots > 0}
  <FileInput multiple value={files} maxSize={ATTACHMENT_SIZE_LIMIT} maxFiles={slots}
    onValueChange={(value) => { files = value; uploadError = null }}
    onReject={() => (uploadError = taskText("Use files under 10 MB and attach up to 12 files per task."))}>
    <FileInputDropzone class="gap-2 px-3 py-4">
      <FileInputTrigger><Paperclip {...icon} /> {taskText("Choose files")}</FileInputTrigger>
      <p class="text-xs text-muted-foreground">{taskText("Or drop files here. Up to 10 MB per file.")}</p>
    </FileInputDropzone>
    {#if files.length}
      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <p class="basis-full text-xs text-muted-foreground wrap-anywhere">{files.map((file) => file.name).join(", ")}</p>
        <Button variant="primary" onclick={attach}>{files.length === 1 ? taskText("Attach file") : taskText("Attach {count} files", { count: count(files.length, language()) })}</Button>
        <Button variant="ghost" onclick={clear}>{taskText("Clear")}</Button>
      </div>
    {/if}
    {#if uploadError}<p role="alert" class="text-xs text-destructive">{uploadError}</p>{/if}
  </FileInput>
{/if}
<AlertDialog open={removing !== null} onOpenChange={(open) => { if (!open) removing = null }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>{taskText("Remove attachment?")}</AlertDialogTitle>
      <AlertDialogDescription>{taskText("{name} will be removed from this task.", { name: removing?.name ?? "" })}</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>{taskText("Cancel")}</AlertDialogClose>
      <Button variant="destructive" data-agent-confirm="Remove this attachment from the task" onclick={remove}>{taskText("Remove attachment")}</Button>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
