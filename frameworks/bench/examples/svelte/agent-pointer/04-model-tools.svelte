<script lang="ts">
// Route a model's tool calls
// Give your model adapter the UI SDK tool schemas and handlers. This demo uses scripted calls.

import { createAgent } from "@ui-sdk/svelte/agent"
import { AgentPointer, createAgentPointer, type AgentPointerController } from "$lib/components/keyframery/agent-pointer"
import { createApprovals } from "$lib/components/keyframery/approval"
import { Button } from "$lib/components/keyframery/button"
import { Input } from "$lib/components/keyframery/input"

"use client"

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

let sent = $state(false)

function setSent(next: typeof sent | ((previous: typeof sent) => typeof sent)) {
  sent = typeof next === "function" ? next(sent) : next
}

let running = $state(false)

function setRunning(next: typeof running | ((previous: typeof running) => typeof running)) {
  running = typeof next === "function" ? next(running) : next
}

const pointer = createAgentPointer()

const agent = typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({
      approvals: createApprovals(),
      authorize: ({ label, action }) =>
        (label === "Delivery note" && action === "setValue") ||
        (label === "Send note" && action === "press"),
    }),
  })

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
</script>

<div class="flex w-full max-w-sm flex-col gap-3">
  <Input aria-label="Delivery note" />
  <div class="flex flex-wrap gap-2">
    <Button data-agent-confirm="Send the delivery note" disabled={sent} onclick={() => setSent(true)}>{sent ? "Note sent" : "Send note"}</Button>
    <Button variant="primary" data-agent-hidden disabled={running || sent} onclick={run}>Run sample turn</Button>
  </div>
  <AgentPointer controller={pointer} />
</div>
