// Agent composer
// Draft with the local bridge. Dispatch stays a distinct action with an approval prompt for agents.
"use client"

import { useState } from "react"
import { createAgent } from "@ui-sdk/react/agent"
import { Button } from "@/components/ui/button"
import { RichTextEditor } from "@/components/ui/rich-text-editor"

export default function AgentComposer() {
  const [status, setStatus] = useState<"idle" | "saved">("idle")
  const [message, setMessage] = useState("")
  return <div className="w-full max-w-[630px] space-y-3">
    <RichTextEditor label="Delivery follow-up" layout="composer" placeholder="Write a delivery update…" agentExcerpt saveState={status}
      footerAction={<Button size="sm" variant="primary" data-agent-confirm="Send the delivery follow-up to Morgan"
        onClick={() => setMessage("Mock reply sent")}>Send reply</Button>} />
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="ghost" onClick={async () => {
        const agent = createAgent()
        const editor = agent.snapshot().find(item => item.component === "rich-text-editor" && item.label === "Delivery follow-up")
        if (!editor) return
        const result = await agent.act({ steps: [{ ref: editor.ref, action: "setValue", args: [{
          format: "markdown", content: "Hi Morgan,\n\nThe replacement is packed and will be collected this afternoon.",
        }] }] })
        if (result.ok) setStatus("saved")
        setMessage(result.ok ? "Draft ready for review" : "Draft was kept")
      }}>Draft with agent</Button>
      <span className="text-xs text-muted-foreground" role="status">{message}</span>
    </div>
  </div>
}
