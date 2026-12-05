// Controlled draft
// Accept the document immediately, debounce persistence, and retry or restore after a failed save.
"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { RichTextEditor, type DocumentV1 } from "@/components/ui/rich-text-editor"
import { readJSON, writeHTML } from "@/components/core/rich-text-editor-model"

const initial: DocumentV1 = {
  version: 1, type: "doc", blocks: [
    { type: "paragraph", content: [{ type: "text", text: "The revised route includes the afternoon pickup." }] },
  ],
}

export default function ControlledDraft() {
  const [value, setValue] = useState(initial)
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")
  const [exported, setExported] = useState("")
  const draft = useRef({ value: initial, revision: 0 })
  const acknowledged = useRef({ value: initial, revision: 0 })
  const failed = useRef<number | null>(null)
  const simulateFailure = useRef(true)
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const inFlight = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const queued = useRef(false)

  function save() {
    clearTimeout(pending.current)
    if (inFlight.current) { queued.current = true; return }
    const write = draft.current
    setStatus("saving")
    inFlight.current = setTimeout(() => {
      inFlight.current = undefined
      if (simulateFailure.current) {
        simulateFailure.current = false
        failed.current = write.revision
        setStatus("error")
      } else {
        acknowledged.current = write
        failed.current = null
        setStatus("saved")
      }
      if (queued.current) {
        queued.current = false
        if (write.revision !== draft.current.revision) save()
      }
    }, 180)
  }

  function restore() {
    if (failed.current !== draft.current.revision) return
    const restored = acknowledged.current.value
    draft.current = { value: restored, revision: draft.current.revision + 1 }
    failed.current = null
    setValue(restored)
    setStatus("saved")
  }

  useEffect(() => () => {
    clearTimeout(pending.current)
    clearTimeout(inFlight.current)
  }, [])

  return <div className="w-full max-w-[630px] space-y-3">
    <RichTextEditor label="Dispatch update" subtitle="Draft" value={value} saveState={status}
      onValueChange={next => {
        if (typeof next === "string") return
        draft.current = { value: next, revision: draft.current.revision + 1 }
        setValue(next)
        clearTimeout(pending.current)
        pending.current = setTimeout(save, 350)
      }} />
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={save}>{status === "error" ? "Retry save" : "Save draft"}</Button>
      <Button size="sm" variant="ghost" disabled={status !== "error"} onClick={restore}>Restore saved draft</Button>
      <Button size="sm" variant="ghost" onClick={() => setExported(writeHTML(readJSON(value)))}>HTML</Button>
      <Button size="sm" variant="ghost" onClick={async () => {
        const { writeMarkdown } = await import("@/components/core/rich-text-editor-markdown")
        const { content, losses } = writeMarkdown(readJSON(draft.current.value))
        setExported([content, ...losses].join("\n"))
      }}>Markdown</Button>
    </div>
    {exported && <pre className="overflow-auto rounded-lg bg-muted p-3 text-xs">{exported}</pre>}
  </div>
}
