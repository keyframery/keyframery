// Basic
// A planned step sets a value through the bridge. Values are hidden from the cursor by default.

"use client"

import { createAgent } from "@ui-sdk/react/agent"
import * as React from "react"

import { AgentPointer, createAgentPointer } from "@/components/ui/agent-pointer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function Usage() {
  const [pointer] = React.useState(createAgentPointer)
  const [agent] = React.useState(() => typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({ authorize: (step) => step.label === "Booking name" && step.action === "setValue" }),
  }))
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Input aria-label="Booking name" />
      <Button data-agent-hidden onClick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Booking name", action: "setValue", args: ["Maya Okafor"] }],
      })}>Enter booking name</Button>
      <AgentPointer controller={pointer} label="Claude" />
    </div>
  )
}
