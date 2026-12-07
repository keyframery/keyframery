<script setup lang="ts">
import type { ChangeDetails } from "@ui-sdk/core"
import { withSource } from "@ui-sdk/vue/observe"
import { onBeforeUnmount, onMounted, ref } from "vue"

import { RichTextEditor, type ChangeReason, type DocumentV1 } from "@/components/keyframery/rich-text-editor"

import type { Note } from "../data"
import { frontdeskEditorLabels } from "../editor-strings"
import { localeForLanguage } from "../format"
import { useT } from "../i18n"
import { noteEditorLabels } from "../notes-strings"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ note: Note; writable: boolean }>()
const { state, actions } = useStore()
const t = useT()
const headingLevels = [2, 3] as const
const autosaveDelay = 650
const draft = ref<string | null>(null)
const saveState = ref<"saving" | "saved" | "error">("saved")
let timer: ReturnType<typeof setTimeout> | undefined

function save() {
  clearTimeout(timer)
  if (draft.value === null) return
  try {
    actions.updateNote(props.note.id, { body: draft.value })
    draft.value = null
    saveState.value = "saved"
  } catch {
    saveState.value = "error"
  }
}

function change(value: string | DocumentV1, details: ChangeDetails<ChangeReason>) {
  if (typeof value !== "string" || value === (draft.value ?? props.note.body)) return
  if (details.source === "agent") {
    // Agent writes have to retain their source for the workspace approval policy.
    try {
      withSource(details.source, () => actions.updateNote(props.note.id, { body: value }))
      clearTimeout(timer)
      draft.value = null
      saveState.value = "saved"
    } catch {
      details.cancel()
    }
    return
  }
  draft.value = value
  saveState.value = "saving"
  clearTimeout(timer)
  timer = setTimeout(save, autosaveDelay)
}

// A navigation can happen before the debounce finishes. Keep the editor's status correct on bfcache restore too.
onMounted(() => window.addEventListener("pagehide", save))
onBeforeUnmount(() => {
  window.removeEventListener("pagehide", save)
  save()
})
</script>

<template>
  <RichTextEditor
    class="[--rich-text-editor-body-size:.95rem] [--rich-text-editor-inset:clamp(1rem,6cqi,3rem)]
      [--rich-text-editor-min-height:18rem] [--rich-text-editor-surface:var(--card)]
      [&_.kf-editor-footer]:border-t [&_.kf-editor-footer]:border-border
      [&_.kf-editor-text_:is(p,h2,h3):not([dir])]:[unicode-bidi:plaintext]"
    format="html"
    layout="document"
    :heading-levels="headingLevels"
    :label="t('Note content')"
    :placeholder="t('Start writing…')"
    :locale="localeForLanguage(state.appearance.language)"
    :dir="state.appearance.dir"
    :labels="frontdeskEditorLabels(state.appearance.language, noteEditorLabels(state.appearance.language))"
    :read-only="!writable"
    :value="draft ?? note.body"
    counts="words"
    :save-state="writable ? saveState : 'idle'"
    @retry-save="save"
    @value-change="change"
  />
</template>
