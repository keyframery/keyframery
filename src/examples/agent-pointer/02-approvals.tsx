// With approvals
// The human decision runs once in the bridge. Approving the marked action archives the draft.
"use client"

import { createAgent } from "@ui-sdk/react/agent"
import * as React from "react"

import { AgentPointer, createAgentPointer } from "@/components/ui/agent-pointer"
import { createApprovals } from "@/components/ui/approval"
import { Button } from "@/components/ui/button"

export default function WithApprovals() {
  const [archived, setArchived] = React.useState(false)
  const [pointer] = React.useState(createAgentPointer)
  const [agent] = React.useState(() => typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({
      authorize: (step) => step.label === "Archive draft" && step.action === "press",
      approvals: createApprovals({ keep: 0 }),
    }),
  }))

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Button aria-label="Archive draft" data-agent-confirm="Archive the unsent draft" onClick={() => setArchived(true)}>
        Archive draft
      </Button>
      <Button data-agent-hidden onClick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Archive draft", action: "press" }],
      })}>Ask Claude</Button>
      <span role="status" className="text-[12px] text-muted-foreground">{archived ? "Draft archived" : "Unsent draft"}</span>
      <AgentPointer controller={pointer} />
    </div>
  )
}
