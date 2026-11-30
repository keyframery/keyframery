// With UI SDK's agent bridge
// Pass the human approval handler to `createAgent`. Give `registerTools` a separate caller policy: here WebMCP can request this one action. A `data-agent-confirm` step waits for the person once. Aborting denies the request.
import { createAgent, registerTools } from "@ui-sdk/react/agent"
import * as React from "react"

import { Approval, createApprovals } from "@/components/ui/approval"
import { Button } from "@/components/ui/button"

const approvals = createApprovals()
const agent = typeof window === "undefined" ? undefined : createAgent({ allow: approvals.allow })
if (agent) registerTools(agent, {
  allow: (step) => step.action === "press" && step.confirm === "Deletes order #1048 for good",
})

export default function ApprovalAgentBridge() {
  const requests = React.useSyncExternalStore(approvals.subscribe, approvals.requests, approvals.requests)
  const [deleted, setDeleted] = React.useState(false)
  return (
    <div className="flex w-full max-w-[440px] flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button size="sm" data-agent-confirm="Deletes order #1048 for good" disabled={deleted} onClick={() => setDeleted(true)}>
          {deleted ? "Deleted" : "Delete order #1048"}
        </Button>
        <Button size="sm" variant="ghost" data-agent-hidden onClick={() => agent?.act({ steps: [{ ref: "Delete order #1048", action: "press" }] })}>
          Let the agent try
        </Button>
      </div>
      {requests.map((request) => (
        <Approval key={request.id} request={request} title="Delete an order" allowAlways />
      ))}
    </div>
  )
}
