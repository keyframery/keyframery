import { createAgent } from "@ui-sdk/solid/agent"
import { AgentPointer, createAgentPointer } from "@/components/keyframery/agent-pointer"
import { Button } from "@/components/keyframery/button"
import { Form, FormStatus, FormSubmit } from "@/components/keyframery/form"

export default function ResolveTarget() {
  let submit: HTMLButtonElement | undefined
  const pointer = createAgentPointer({
    resolveTarget: (step) => step.action === "submit" ? submit : undefined,
  })
  const agent = typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({ authorize: (step) => step.label === "Confirm RSVP" && step.action === "submit" }),
  })
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-3">
      <Form aria-label="Confirm RSVP" submit={() => ({ message: "RSVP confirmed." })}>
        <FormSubmit ref={(el) => { submit = el }}>Confirm RSVP</FormSubmit>
        <FormStatus />
      </Form>
      <Button data-agent-hidden onClick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Confirm RSVP", action: "submit" }],
      })}>Ask Claude</Button>
      <AgentPointer controller={pointer} />
    </div>
  )
}
