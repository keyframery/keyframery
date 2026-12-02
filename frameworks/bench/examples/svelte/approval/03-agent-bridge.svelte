<script module lang="ts">
  // With UI SDK's agent bridge
  // A data-agent-confirm step waits for the person once. Aborting denies the request.
  import { createAgent, registerTools } from "@ui-sdk/svelte/agent"
  import { createApprovals } from "$lib/components/keyframery/approval"

  const approvals = createApprovals()
  const agent = typeof window === "undefined" ? undefined : createAgent({ allow: approvals.allow })
  if (agent) registerTools(agent, {
    allow: (step) => step.action === "press" && step.confirm === "Deletes order #1048 for good",
  })
</script>

<script lang="ts">
  import { onMount } from "svelte"
  import { Approval } from "$lib/components/keyframery/approval"
  import { Button } from "$lib/components/keyframery/button"

  let requests = $state.raw(approvals.requests())
  let deleted = $state(false)
  onMount(() => approvals.subscribe(() => { requests = approvals.requests() }))
</script>

<div class="flex w-full max-w-[440px] flex-col gap-3">
  <div class="flex items-center gap-2">
    <Button size="sm" data-agent-confirm="Deletes order #1048 for good" disabled={deleted} onclick={() => { deleted = true }}>
      {deleted ? "Deleted" : "Delete order #1048"}
    </Button>
    <Button size="sm" variant="ghost" data-agent-hidden onclick={() => agent?.act({ steps: [{ ref: "Delete order #1048", action: "press" }] })}>
      Let the agent try
    </Button>
  </div>
  {#each requests as request (request.id)}
    <Approval {request} title="Delete an order" allowAlways />
  {/each}
</div>
