<script lang="ts">
// With approvals
// The human decision runs once in the bridge. Approving the marked action archives the draft.

import { createAgent } from "@ui-sdk/svelte/agent"
import { AgentPointer, createAgentPointer } from "$lib/components/keyframery/agent-pointer"
import { createApprovals } from "$lib/components/keyframery/approval"
import { Button } from "$lib/components/keyframery/button"

"use client"

let archived = $state(false)

function setArchived(next: typeof archived | ((previous: typeof archived) => typeof archived)) {
  archived = typeof next === "function" ? next(archived) : next
}

const pointer = createAgentPointer()

const agent = typeof window === "undefined" ? undefined : createAgent({
    allow: pointer.wrapAllow({
      authorize: (step) => step.label === "Archive draft" && step.action === "press",
      approvals: createApprovals({ keep: 0 }),
    }),
  })
</script>

<div class="flex w-full max-w-sm flex-col items-start gap-3">
  <Button aria-label="Archive draft" data-agent-confirm="Archive the unsent draft" onclick={() => setArchived(true)}>Archive draft</Button>
  <Button data-agent-hidden onclick={() => agent && pointer.run(agent, {
        steps: [{ ref: "Archive draft", action: "press" }],
      })}>Ask Claude</Button>
  <span role="status" class="text-[12px] text-muted-foreground">{archived ? "Draft archived" : "Unsent draft"}</span>
  <AgentPointer controller={pointer} />
</div>
