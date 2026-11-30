// Route a model's tool calls
// Give your model adapter the UI SDK tool schemas and handlers. This demo uses scripted calls.
"use client"

import { createAgent } from "@ui-sdk/react/agent"
import * as React from "react"

import { AgentPointer, createAgentPointer, type AgentPointerController } from "@/components/ui/agent-pointer"
import { createApprovals } from "@/components/ui/approval"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Bridge = ReturnType<typeof createAgent>
type ToolHandlers = Pick<Bridge, "snapshot" | "query" | "act">
type ModelLoop = (tools: Bridge["tools"], handlers: ToolHandlers) => Promise<unknown>

function runTurn(pointer: AgentPointerController, agent: Bridge, runModel: ModelLoop) {
  return pointer.session(() => runModel(agent.tools, {
    snapshot: agent.snapshot,
    query: (input) => agent.query({ ...input, closed: false }),
    act: (input) => pointer.run(agent, input),
  }))
}

export default function ModelTools() {
  const [sent, setSent] = React.useState(false)
  const [running, setRunning] = React.useState(false)
  const [pointer] = React.useState(createAgentPointer)
  const [agent] = React.useState(() => typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({
      approvals: createApprovals(),
      authorize: ({ label, action }) =>
        (label === "Delivery note" && action === "setValue") ||
        (label === "Send note" && action === "press"),
    }),
  }))

  async function run() {
    if (!agent || running) return
    setRunning(true)
    try {
      // Replace this callback with your model loop. Validate each tool call against its schema.
      await runTurn(pointer, agent, async (_tools, handlers) => {
        await handlers.query({ text: "Delivery note" })
        const entered = await handlers.act({
          steps: [{ ref: "Delivery note", action: "setValue", args: ["Leave at reception"] }],
        })
        if (entered.ok) await handlers.act({ steps: [{ ref: "Send note", action: "press" }] })
      })
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Input aria-label="Delivery note" />
      <div className="flex flex-wrap gap-2">
        <Button data-agent-confirm="Send the delivery note" disabled={sent} onClick={() => setSent(true)}>
          {sent ? "Note sent" : "Send note"}
        </Button>
        <Button variant="primary" data-agent-hidden disabled={running || sent} onClick={run}>Run sample turn</Button>
      </div>
      <AgentPointer controller={pointer} />
    </div>
  )
}
