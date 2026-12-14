import { createSignal } from "solid-js"
import type { Editor } from "@tiptap/core"
import { Button } from "@/components/keyframery/button"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"

export default function CommentComposer() {
  let editor: Editor | null = null
  const [draft, setDraft] = createSignal("<p>I can check the north gate before the afternoon pickup.</p>")
  const [sent, setSent] = createSignal("")

  function send() {
    const text = editor?.getText().trim()
    if (!text || editor?.view.composing) return
    setSent(text)
    setDraft("")
  }

  return (
    <div class="w-full max-w-xl space-y-3" onKeyDown={event => {
      if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
        event.shiftKey || event.isComposing || editor?.view.composing) return
      if (!editor?.view.dom.contains(event.target as Node)) return
      event.preventDefault()
      event.stopPropagation()
      send()
    }}>
      <RichTextEditor label="Reply to Morgan" layout="composer" format="html" value={draft()}
        onReady={instance => { editor = instance }}
        onValueChange={next => { if (typeof next === "string") setDraft(next) }}
        counts="none" placeholder="Write a reply…"
        footerAction={<Button type="button" size="sm" variant="primary" aria-keyshortcuts="Meta+Enter Control+Enter" onClick={send}>
          Send <span aria-hidden="true" class="opacity-70">⌘↵</span>
        </Button>} />
      {sent() && <p role="status" class="px-1 text-sm text-muted-foreground">Comment sent. {sent()}</p>}
    </div>
  )
}
