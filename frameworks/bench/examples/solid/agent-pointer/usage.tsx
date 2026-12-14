import { createAgent } from "@ui-sdk/solid/agent"
import { AgentPointer, createAgentPointer } from "@/components/keyframery/agent-pointer"
import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"

export default function Usage() {
  const pointer = createAgentPointer()
  const agent = typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({ authorize: (step) => step.label === "Booking name" && step.action === "setValue" }),
  })
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <Input aria-label="Booking name" />
      <Button data-agent-hidden="true" onClick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Booking name", action: "setValue", args: ["Maya Okafor"] }],
      })}>Enter booking name</Button>
      <AgentPointer controller={pointer} label="Claude" />
    </div>
  )
}
