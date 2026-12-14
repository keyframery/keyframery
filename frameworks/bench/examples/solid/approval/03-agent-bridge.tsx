import { createSignal, onCleanup } from "solid-js"
import { createAgent, registerTools } from "@ui-sdk/solid/agent"
import { Approval, createApprovals } from "@/components/keyframery/approval"
import { Button } from "@/components/keyframery/button"

const approvals = createApprovals()
const agent = typeof window === "undefined" ? undefined : createAgent({ allow: approvals.allow })
if (agent) registerTools(agent, {
  allow: (step) => step.action === "press" && step.confirm === "Deletes order #1048 for good",
})

export default function ApprovalAgentBridge() {
  const [requests, setRequests] = createSignal(approvals.requests())
  onCleanup(approvals.subscribe(() => setRequests(approvals.requests())))
  const [deleted, setDeleted] = createSignal(false)
  return (
    <div class="flex w-full max-w-[440px] flex-col gap-3">
      <div class="flex items-center gap-2">
        <Button size="sm" data-agent-confirm="Deletes order #1048 for good" disabled={deleted()} onClick={() => setDeleted(true)}>
          {deleted() ? "Deleted" : "Delete order #1048"}
        </Button>
        <Button size="sm" variant="ghost" data-agent-hidden onClick={() => agent?.act({ steps: [{ ref: "Delete order #1048", action: "press" }] })}>
          Let the agent try
        </Button>
      </div>
      {requests().map((request) => (
        <Approval request={request} title="Delete an order" allowAlways />
      ))}
    </div>
  )
}
