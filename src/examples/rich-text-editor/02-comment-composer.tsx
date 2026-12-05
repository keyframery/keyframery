// Comment composer
// Keep formatting below the reply and send with Ctrl or Command + Enter.
"use client"

import { useRef, useState } from "react"
import type { Editor } from "@tiptap/core"
import { Button } from "@/components/ui/button"
import { RichTextEditor } from "@/components/ui/rich-text-editor"

export default function CommentComposer() {
  const editor = useRef<Editor | null>(null)
  const [draft, setDraft] = useState("<p>I can check the north gate before the afternoon pickup.</p>")
  const [sent, setSent] = useState("")

  function send() {
    const text = editor.current?.getText().trim()
    if (!text || editor.current?.view.composing) return
    setSent(text)
    setDraft("")
  }

  return (
    <div className="w-full max-w-xl space-y-3" onKeyDownCapture={event => {
      if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
        event.shiftKey || event.nativeEvent.isComposing || editor.current?.view.composing) return
      if (!editor.current?.view.dom.contains(event.target as Node)) return
      event.preventDefault()
      event.stopPropagation()
      send()
    }}>
      <RichTextEditor label="Reply to Morgan" layout="composer" format="html" value={draft}
        onReady={instance => { editor.current = instance }}
        onValueChange={next => { if (typeof next === "string") setDraft(next) }}
        counts="none" placeholder="Write a reply…"
        footerAction={<Button type="button" size="sm" variant="primary" aria-keyshortcuts="Meta+Enter Control+Enter" onClick={send}>
          Send <span aria-hidden className="opacity-70">⌘↵</span>
        </Button>} />
      {sent && <p role="status" className="px-1 text-sm text-muted-foreground">Comment sent. {sent}</p>}
    </div>
  )
}
