<script setup lang="ts">
// With approvals
// The human decision runs once in the bridge. Approving the marked action archives the draft.
import { createAgent } from "@ui-sdk/vue/agent"
import { ref } from "vue"

import { AgentPointer, createAgentPointer } from "@/components/keyframery/agent-pointer"
import { createApprovals } from "@/components/keyframery/approval"
import { Button } from "@/components/keyframery/button"

const archived = ref(false)
const pointer = createAgentPointer()
const agent = typeof window === "undefined" ? undefined : createAgent({
  allow: pointer.wrapAllow({
    authorize: (step) => step.label === "Archive draft" && step.action === "press",
    approvals: createApprovals({ keep: 0 }),
  }),
})

function run() {
  if (agent) return pointer.run(agent, { steps: [{ ref: "Archive draft", action: "press" }] })
}
</script>

<template>
  <div class="flex w-full max-w-sm flex-col items-start gap-3">
    <Button aria-label="Archive draft" data-agent-confirm="Archive the unsent draft" @click="archived = true">
      Archive draft
    </Button>
    <Button data-agent-hidden="true" @click="run">Ask Claude</Button>
    <span role="status" class="text-[12px] text-muted-foreground">{{ archived ? "Draft archived" : "Unsent draft" }}</span>
    <AgentPointer :controller="pointer" />
  </div>
</template>
