import { createSignal } from "solid-js"
import { createAgent } from "@ui-sdk/solid/agent"
import { AgentPointer, createAgentPointer } from "@/components/keyframery/agent-pointer"
import { createApprovals } from "@/components/keyframery/approval"
import { Button } from "@/components/keyframery/button"

export default function WithApprovals() {
  const [archived, setArchived] = createSignal(false)
  const pointer = createAgentPointer()
  const agent = typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({
      authorize: (step) => step.label === "Archive draft" && step.action === "press",
      approvals: createApprovals({ keep: 0 }),
    }),
  })

  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-3">
      <Button aria-label="Archive draft" data-agent-confirm="Archive the unsent draft" onClick={() => setArchived(true)}>
        Archive draft
      </Button>
      <Button data-agent-hidden onClick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Archive draft", action: "press" }],
      })}>Ask Claude</Button>
      <span role="status" class="text-[12px] text-muted-foreground">{archived() ? "Draft archived" : "Unsent draft"}</span>
      <AgentPointer controller={pointer} />
    </div>
  )
}
