// Agent composer
// Draft with the local bridge. Dispatch stays a distinct action with an approval prompt for agents.
"use client"

import { useRef, useState } from "react"
import type { Editor } from "@tiptap/core"
import { createAgent } from "@ui-sdk/react/agent"
import { Button } from "@/components/ui/button"
import { RichTextEditor } from "@/components/ui/rich-text-editor"

export default function AgentComposer() {
  const editor = useRef<Editor | null>(null)
  const [message, setMessage] = useState("")

  function send() {
    if (!editor.current?.getText().trim() || editor.current.view.composing) return
    setMessage("Mock reply sent")
  }

  return <div className="w-full max-w-[630px] space-y-3" onKeyDownCapture={event => {
    if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
      event.shiftKey || event.nativeEvent.isComposing || editor.current?.view.composing) return
    if (!editor.current?.view.dom.contains(event.target as Node)) return
    event.preventDefault()
    event.stopPropagation()
    send()
  }}>
    <RichTextEditor label="Delivery follow-up" layout="composer" placeholder="Write a delivery update…" agentExcerpt counts="none"
      onReady={instance => { editor.current = instance }}
      footerAction={<Button type="button" size="sm" variant="primary" aria-label="Send reply" aria-keyshortcuts="Meta+Enter Control+Enter"
        data-agent-confirm="Send the delivery follow-up to Morgan" onClick={send}>
        Send <span aria-hidden className="opacity-70">⌘↵</span>
      </Button>} />
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="ghost" onClick={async () => {
        const agent = createAgent()
        const editor = agent.snapshot().find(item => item.component === "rich-text-editor" && item.label === "Delivery follow-up")
        if (!editor) return
        const result = await agent.act({ steps: [{ ref: editor.ref, action: "setValue", args: [{
          format: "markdown", content: "Hi Morgan,\n\nThe replacement is packed and will be collected this afternoon.",
        }] }] })
        setMessage(result.ok ? "Draft ready for review" : "Draft was kept")
      }}>Draft with agent</Button>
      <span className="text-xs text-muted-foreground" role="status">{message}</span>
    </div>
  </div>
}
