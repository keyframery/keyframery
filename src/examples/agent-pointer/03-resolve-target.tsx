// Resolve a target
// Point to the submit button when the bridge reports the form itself.
"use client"

import { createAgent } from "@ui-sdk/react/agent"
import * as React from "react"

import { AgentPointer, createAgentPointer } from "@/components/ui/agent-pointer"
import { Button } from "@/components/ui/button"
import { Form, FormStatus, FormSubmit } from "@/components/ui/form"

export default function ResolveTarget() {
  const submit = React.useRef<HTMLButtonElement>(null)
  const [pointer] = React.useState(() => createAgentPointer({
    resolveTarget: (step) => step.action === "submit" ? submit.current ?? undefined : undefined,
  }))
  const [agent] = React.useState(() => typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({ authorize: (step) => step.label === "Confirm RSVP" && step.action === "submit" }),
  }))
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Form aria-label="Confirm RSVP" submit={() => ({ message: "RSVP confirmed." })}>
        <FormSubmit ref={submit}>Confirm RSVP</FormSubmit>
        <FormStatus />
      </Form>
      <Button data-agent-hidden onClick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Confirm RSVP", action: "submit" }],
      })}>Ask Claude</Button>
      <AgentPointer controller={pointer} />
    </div>
  )
}
