<script setup lang="ts">
// Resolve a target
// Point to the submit button when the bridge reports the form itself.
import { createAgent } from "@ui-sdk/vue/agent"
import { ref } from "vue"

import { AgentPointer, createAgentPointer } from "@/components/keyframery/agent-pointer"
import { Button } from "@/components/keyframery/button"
import { Form, FormStatus, FormSubmit } from "@/components/keyframery/form"

const scope = ref<HTMLElement>()
const pointer = createAgentPointer({
  resolveTarget: (step) => step.action === "submit" ? scope.value?.querySelector("button[type=submit]") ?? undefined : undefined,
})
const agent = typeof window === "undefined" ? undefined : createAgent({
  allow: pointer.wrapAllow({ authorize: (step) => step.label === "Confirm RSVP" && step.action === "submit" }),
})

function run() {
  if (agent) return pointer.run(agent, { steps: [{ ref: "Confirm RSVP", action: "submit" }] })
}
</script>

<template>
  <div ref="scope" class="flex w-full max-w-sm flex-col items-start gap-3">
    <Form aria-label="Confirm RSVP" :submit="() => ({ message: 'RSVP confirmed.' })">
      <FormSubmit>Confirm RSVP</FormSubmit>
      <FormStatus />
    </Form>
    <Button data-agent-hidden="true" @click="run">Ask Claude</Button>
    <AgentPointer :controller="pointer" />
  </div>
</template>
