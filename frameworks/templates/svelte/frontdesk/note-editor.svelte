<script lang="ts">
  import { withSource } from "@ui-sdk/svelte/observe"
  import { onMount } from "svelte"

  import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"

  import type { Note } from "./data"
  import { frontdeskEditorLabels } from "./editor-strings"
  import { localeForLanguage } from "./format"
  import { translate } from "./i18n"
  import { noteEditorLabels } from "./notes-strings"
  import { useStore } from "./store.svelte"

  let { note, writable }: { note: Note; writable: boolean } = $props()
  const store = useStore()
  const { actions } = store
  let appearance = $derived(store.state.appearance)
  let draft = $state<string | null>(null)
  let saveState = $state<"saving" | "saved" | "error">("saved")
  let timer: ReturnType<typeof setTimeout> | undefined
  const headingLevels = [2, 3] as const

  function save() {
    clearTimeout(timer)
    if (draft === null) return
    try {
      actions.updateNote(note.id, { body: draft })
      draft = null
      saveState = "saved"
    } catch {
      saveState = "error"
    }
  }

  onMount(() => {
    window.addEventListener("pagehide", save)
    return () => {
      window.removeEventListener("pagehide", save)
      save()
    }
  })
</script>

<RichTextEditor
  class="[--rich-text-editor-body-size:.95rem] [--rich-text-editor-inset:clamp(1rem,6cqi,3rem)] [--rich-text-editor-min-height:18rem] [--rich-text-editor-surface:var(--card)] [&_.kf-editor-footer]:border-t [&_.kf-editor-footer]:border-border [&_.kf-editor-text_:is(p,h2,h3):not([dir])]:[unicode-bidi:plaintext]"
  format="html" layout="document" {headingLevels}
  label={translate(appearance.language, "Note content")}
  placeholder={translate(appearance.language, "Start writing…")}
  locale={localeForLanguage(appearance.language)}
  dir={appearance.dir}
  labels={frontdeskEditorLabels(appearance.language, noteEditorLabels(appearance.language))}
  readOnly={!writable}
  value={draft ?? note.body}
  counts="words"
  saveState={writable ? saveState : "idle"}
  onRetrySave={save}
  onValueChange={(value, details) => {
    if (typeof value !== "string" || value === (draft ?? note.body)) return
    if (details.source === "agent") {
      try {
        withSource(details.source, () => actions.updateNote(note.id, { body: value }))
        clearTimeout(timer)
        draft = null
        saveState = "saved"
      } catch {
        details.cancel()
      }
      return
    }
    draft = value
    saveState = "saving"
    clearTimeout(timer)
    timer = setTimeout(save, 650)
  }}
/>
