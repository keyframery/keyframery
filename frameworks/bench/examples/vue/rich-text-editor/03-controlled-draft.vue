<!-- Controlled draft -->
<!-- Accept the document immediately, debounce persistence, and retry or restore after a failed save. -->
<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from "vue"

import { Button } from "@/components/keyframery/button"
import { RichTextEditor, type DocumentV1 } from "@/components/keyframery/rich-text-editor"
import { readJSON, writeHTML } from "@/components/keyframery/core/rich-text-editor-model-core"

const initial: DocumentV1 = {
  version: 1, type: "doc", blocks: [
    { type: "paragraph", content: [{ type: "text", text: "The revised route includes the afternoon pickup." }] },
  ],
}
const value = shallowRef<DocumentV1 | string>(initial)
const status = ref<"idle" | "saving" | "saved" | "error">("idle")
const exported = ref("")
let draft = { value: initial, revision: 0 }
let acknowledged = draft
let failed: number | null = null
let simulateFailure = true
let pending: ReturnType<typeof setTimeout> | undefined
let inFlight: ReturnType<typeof setTimeout> | undefined
let queued = false

function save() {
  clearTimeout(pending)
  if (inFlight) { queued = true; return }
  const write = draft
  status.value = "saving"
  inFlight = setTimeout(() => {
    inFlight = undefined
    if (simulateFailure) {
      simulateFailure = false
      failed = write.revision
      status.value = "error"
    } else {
      acknowledged = write
      failed = null
      status.value = "saved"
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
  value.value = restored
  status.value = "saved"
}

function accept(next: DocumentV1 | string) {
  if (typeof next === "string") return
  draft = { value: next, revision: draft.revision + 1 }
  clearTimeout(pending)
  pending = setTimeout(save, 350)
}

async function exportMarkdown() {
  const { writeMarkdown } = await import("@/components/keyframery/core/rich-text-editor-markdown-core")
  const { content, losses } = writeMarkdown(readJSON(draft.value))
  exported.value = [content, ...losses].join("\n")
}

onBeforeUnmount(() => {
  clearTimeout(pending)
  clearTimeout(inFlight)
})
</script>

<template>
  <div class="w-full max-w-[630px] space-y-3">
    <RichTextEditor v-model:value="value" label="Dispatch update" subtitle="Draft"
      :save-state="status" @value-change="accept" />
    <div class="flex flex-wrap gap-2">
      <Button size="sm" @click="save">{{ status === "error" ? "Retry save" : "Save draft" }}</Button>
      <Button size="sm" variant="ghost" :disabled="status !== 'error'" @click="restore">Restore saved draft</Button>
      <Button size="sm" variant="ghost" @click="exported = writeHTML(readJSON(value))">HTML</Button>
      <Button size="sm" variant="ghost" @click="exportMarkdown">Markdown</Button>
    </div>
    <pre v-if="exported" class="overflow-auto rounded-lg bg-muted p-3 text-xs">{{ exported }}</pre>
  </div>
</template>
