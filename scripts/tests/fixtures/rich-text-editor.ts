import { checkPattern } from "@ui-sdk/core/testing"

import type { DocumentV1 } from "../../../src/components/core/rich-text-editor-model"

type Value = DocumentV1 | string
type Details = { reason: string; source: string; canceled: boolean; cancel(): void }
type QueryContext = { signal: AbortSignal }
type UploadContext = QueryContext & { id: string; onProgress(progress: number): void }
type Options = {
  format: "json" | "html" | "markdown"
  value?: Value
  defaultValue?: Value
  label: string
  placeholder: string
  layout: "composer" | "document"
  dir: "ltr" | "rtl" | "auto"
  readOnly: boolean
  disabled: boolean
  required: boolean
  invalid: boolean
  agentExcerpt: boolean
  controlled: boolean
  privacy: "visible" | "secret" | "hidden"
}

export const fixtureLabel = "Reply to Morgan"
export const fixtureImage = "https://example.com/rich-text-editor-test.png"

export function paragraphs(...lines: string[]): DocumentV1 {
  return {
    version: 1,
    type: "doc",
    blocks: (lines.length ? lines : [""]).map(text => ({
      type: "paragraph",
      content: text ? [{ type: "text", text }] : [],
    })),
  }
}

export function createRichTextFixture() {
  const defaults: Options = {
    format: "json", value: paragraphs(), label: fixtureLabel, placeholder: "Write a reply…",
    layout: "composer", dir: "ltr", readOnly: false, disabled: false, required: false,
    invalid: false, agentExcerpt: false, controlled: true, privacy: "visible",
  }
  let options = defaults
  let epoch = 0
  let revision = 0
  let version = 0
  let sent = 0
  let failSave = false
  let rejectNext = false
  let failUploads = 0
  let acceptedValue = defaults.value!
  let acknowledgedValue = acceptedValue
  let failedRevision: number | undefined
  let saveState: "idle" | "saving" | "saved" | "error" = "idle"
  let timer: ReturnType<typeof setTimeout> | undefined
  let inFlight: Promise<void> | undefined
  const changes: Array<{ value: Value; reason: string; source: string; canceled: boolean }> = []
  const warnings: Array<{ format: string; loss: string }> = []
  const searches: Array<{ query: string; aborted: boolean }> = []
  const uploads: Array<{ id: string; name: string; aborted: boolean }> = []
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach(listener => listener())
  const snapshot = () => ({ options, epoch, saveState, version, revision, sent })
  let state = snapshot()
  function refresh() {
    state = snapshot()
    notify()
  }

  async function save() {
    clearTimeout(timer)
    if (inFlight) {
      const pending = inFlight
      await pending
      if (acceptedValue !== acknowledgedValue && saveState !== "error") await save()
      return
    }
    const draft = { revision, value: acceptedValue, epoch, version }
    saveState = "saving"
    refresh()
    inFlight = new Promise<void>(resolve => setTimeout(resolve, 65)).then(() => {
      if (draft.epoch !== epoch || draft.version !== version) return
      if (failSave) {
        failSave = false
        failedRevision = draft.revision
        saveState = "error"
      } else {
        acknowledgedValue = draft.value
        version += 1
        failedRevision = undefined
        saveState = "saved"
      }
      refresh()
    })
    try {
      await inFlight
    } finally {
      inFlight = undefined
    }
  }

  function onValueChange(value: Value, details: Details) {
    if (rejectNext) {
      rejectNext = false
      details.cancel()
    }
    changes.push({ value, reason: details.reason, source: details.source, canceled: details.canceled })
    if (details.canceled) return
    revision += 1
    acceptedValue = value
    if (options.controlled) options = { ...options, value }
    refresh()
    clearTimeout(timer)
    timer = setTimeout(() => { void save() }, 350)
  }

  function configure(patch: Partial<Options> = {}) {
    clearTimeout(timer)
    options = { ...defaults, ...patch }
    if (!options.controlled) options = { ...options, defaultValue: patch.defaultValue ?? options.value, value: undefined }
    if (patch.format && patch.format !== "json" && typeof options.value !== "string") options = { ...options, value: "" }
    acknowledgedValue = acceptedValue = options.value ?? options.defaultValue ?? paragraphs()
    revision = 0
    version = 0
    sent = 0
    epoch += 1
    failedRevision = undefined
    failSave = false
    rejectNext = false
    failUploads = 0
    saveState = "idle"
    changes.length = 0
    warnings.length = 0
    searches.length = 0
    uploads.length = 0
    refresh()
  }

  return {
    changes, warnings, searches, uploads, checkPattern, onValueChange, configure,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    state: () => state,
    save,
    async send() {
      const draft = { epoch, revision }
      await save()
      if (saveState !== "saved" || draft.epoch !== epoch || draft.revision !== revision) return
      sent += 1
      refresh()
    },
    failNextSave() { failSave = true },
    failNextUpload() { failUploads += 1 },
    rejectNext() { rejectNext = true },
    replace(value: Value) {
      revision += 1
      acceptedValue = value
      options = { ...options, value, controlled: true }
      refresh()
    },
    rollback() {
      if (failedRevision !== revision) return
      acceptedValue = acknowledgedValue
      options = { ...options, value: acknowledgedValue }
      revision += 1
      failedRevision = undefined
      saveState = "saved"
      refresh()
    },
    async searchMentions(query: string, { signal }: QueryContext) {
      const entry = { query, aborted: false }
      searches.push(entry)
      signal.addEventListener("abort", () => { entry.aborted = true }, { once: true })
      await new Promise(resolve => setTimeout(resolve, query === "m" ? 425 : 35))
      if (query === "error") throw new Error("Directory unavailable")
      if (signal.aborted) return []
      const directory = query === "large"
        ? Array.from({ length: 1000 }, (_, index) => ({ id: `p-${index}`, label: `Directory contact ${index}` }))
        : [{ id: "mina", label: "Mina Patel" }, { id: "morgan", label: "Morgan Day" }]
          .filter(person => person.label.toLowerCase().includes(query.toLowerCase()))
      return directory
    },
    async uploadImage(file: File, { signal, id, onProgress }: UploadContext) {
      const entry = { id, name: file.name, aborted: false }
      uploads.push(entry)
      signal.addEventListener("abort", () => { entry.aborted = true }, { once: true })
      onProgress(0.25)
      await new Promise(resolve => setTimeout(resolve, file.name.includes("slow") ? 900 : 110))
      if (signal.aborted) throw new Error("Upload aborted")
      if (failUploads > 0) {
        failUploads -= 1
        throw new Error("Sample upload failed")
      }
      onProgress(1)
      return { src: fixtureImage }
    },
    onImportWarning(warning: { format: string; loss: string }) { warnings.push(warning) },
    slashCommands: [{
      id: "tracking-update", label: "Tracking update", keywords: ["parcel"], command: { type: "insertText" as const, text: "Tracking arrives by email." },
    }],
  }
}

export function editorFixtureProps(fixture: ReturnType<typeof createRichTextFixture>, state: ReturnType<typeof fixture.state>) {
  const { controlled: _controlled, privacy, ...editor } = state.options
  return {
    ...editor,
    saveState: state.saveState,
    "data-agent-secret": privacy === "secret" ? "" : undefined,
    "data-agent-hidden": privacy === "hidden" ? "" : undefined,
    onValueChange: fixture.onValueChange,
    onImportWarning: fixture.onImportWarning,
    searchMentions: fixture.searchMentions,
    slashCommands: fixture.slashCommands,
    uploadImage: fixture.uploadImage,
  }
}
