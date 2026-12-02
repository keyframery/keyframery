<script lang="ts">
  // Resolve a target
  // Point to the submit button when the bridge reports the form itself.
  import { createAgent } from "@ui-sdk/svelte/agent"

  import { AgentPointer, createAgentPointer } from "$lib/components/keyframery/agent-pointer"
  import { Button } from "$lib/components/keyframery/button"
  import { Form, FormStatus, FormSubmit } from "$lib/components/keyframery/form"

  let submit: HTMLElement | undefined
  const pointer = createAgentPointer({
    resolveTarget: (step) => step.action === "submit" ? submit : undefined,
  })
  const agent = typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({ authorize: (step) => step.label === "Confirm RSVP" && step.action === "submit" }),
  })
</script>

<div class="flex w-full max-w-sm flex-col items-start gap-3">
  <Form aria-label="Confirm RSVP" submit={() => ({ message: "RSVP confirmed." })}>
    <FormSubmit {@attach (element) => { submit = element }}>Confirm RSVP</FormSubmit>
    <FormStatus />
  </Form>
  <Button data-agent-hidden onclick={() => agent && pointer.run(agent, {
    steps: [{ ref: "Confirm RSVP", action: "submit" }],
  })}>Ask Claude</Button>
  <AgentPointer controller={pointer} />
</div>
