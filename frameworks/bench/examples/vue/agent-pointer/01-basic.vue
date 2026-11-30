<script setup lang="ts">
// Basic
// A planned step sets a value through the bridge. Values are hidden from the cursor by default.

import { createAgent } from "@ui-sdk/vue/agent"

import { AgentPointer, createAgentPointer } from "@/components/keyframery/agent-pointer"
import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"

const pointer = createAgentPointer()
const agent = typeof window === "undefined" ? undefined : createAgent({
  allow: pointer.wrapAllow({ authorize: (step) => step.label === "Booking name" && step.action === "setValue" }),
})

function run() {
  if (agent) return pointer.run(agent, { steps: [{ ref: "Booking name", action: "setValue", args: ["Maya Okafor"] }] })
}
</script>

<template>
  <div class="flex w-full max-w-sm flex-col gap-3">
    <Input aria-label="Booking name" />
    <Button data-agent-hidden="true" @click="run">Enter booking name</Button>
    <AgentPointer :controller="pointer" label="Claude" />
  </div>
</template>
