<script lang="ts">
// Basic
// A planned step sets a value through the bridge. Values are hidden from the cursor by default.

import { createAgent } from "@ui-sdk/svelte/agent"
import { AgentPointer, createAgentPointer } from "$lib/components/keyframery/agent-pointer"
import { Button } from "$lib/components/keyframery/button"
import { Input } from "$lib/components/keyframery/input"

"use client"

const pointer = createAgentPointer()

const agent = typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({ authorize: (step) => step.label === "Booking name" && step.action === "setValue" }),
  })
</script>

<div class="flex w-full max-w-sm flex-col gap-3">
  <Input aria-label="Booking name" />
  <Button data-agent-hidden onclick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Booking name", action: "setValue", args: ["Maya Okafor"] }],
      })}>Enter booking name</Button>
  <AgentPointer controller={pointer} label="Claude" />
</div>
