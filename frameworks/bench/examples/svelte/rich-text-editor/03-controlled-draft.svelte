<!-- Controlled draft
Accept the document immediately, debounce persistence, and retry or restore after a failed save. -->
<script lang="ts">
  import { onDestroy } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { RichTextEditor, type DocumentV1 } from "$lib/components/keyframery/rich-text-editor"
  import { readJSON, writeHTML } from "$lib/components/keyframery/core/rich-text-editor-model-core"

  const initial: DocumentV1 = {
    version: 1, type: "doc", blocks: [
      { type: "paragraph", content: [{ type: "text", text: "The revised route includes the afternoon pickup." }] },
    ],
  }
  let value = $state.raw<DocumentV1>(initial)
  let status = $state<"idle" | "saving" | "saved" | "error">("idle")
  let exported = $state("")
  let draft = { value: initial, revision: 0 }
  let acknowledged = { value: initial, revision: 0 }
  let failed: number | null = null
  let simulateFailure = true
  let pending: ReturnType<typeof setTimeout> | undefined
  let inFlight: ReturnType<typeof setTimeout> | undefined
  let queued = false

  function save() {
    clearTimeout(pending)
    if (inFlight) { queued = true; return }
    const write = draft
    status = "saving"
    inFlight = setTimeout(() => {
      inFlight = undefined
      if (simulateFailure) {
        simulateFailure = false
        failed = write.revision
        status = "error"
      } else {
        acknowledged = write
        failed = null
        status = "saved"
      }
      if (queued) {
        queued = false
        if (write.revision !== draft.revision) save()
      }
    }, 180)
  }

  function restore() {
    if (failed !== draft.revision) return
    const restored = acknowledged.value
    draft = { value: restored, revision: draft.revision + 1 }
    failed = null
    value = restored
    status = "saved"
  }

  function accept(next: DocumentV1 | string) {
    if (typeof next === "string") return
    draft = { value: next, revision: draft.revision + 1 }
    value = next
    clearTimeout(pending)
    pending = setTimeout(save, 350)
  }

  async function exportMarkdown() {
    const { writeMarkdown } = await import("$lib/components/keyframery/core/rich-text-editor-markdown-core")
    const { content, losses } = writeMarkdown(readJSON(draft.value))
    exported = [content, ...losses].join("\n")
  }

  onDestroy(() => {
    clearTimeout(pending)
    clearTimeout(inFlight)
  })
</script>

<div class="w-full max-w-[630px] space-y-3">
  <RichTextEditor label="Dispatch update" subtitle="Draft" {value} saveState={status} onValueChange={accept} />
  <div class="flex flex-wrap gap-2">
    <Button size="sm" onclick={save}>{status === "error" ? "Retry save" : "Save draft"}</Button>
    <Button size="sm" variant="ghost" disabled={status !== "error"} onclick={restore}>Restore saved draft</Button>
    <Button size="sm" variant="ghost" onclick={() => { exported = writeHTML(readJSON(value)) }}>HTML</Button>
    <Button size="sm" variant="ghost" onclick={exportMarkdown}>Markdown</Button>
  </div>
  {#if exported}<pre class="overflow-auto rounded-lg bg-muted p-3 text-xs">{exported}</pre>{/if}
</div>
