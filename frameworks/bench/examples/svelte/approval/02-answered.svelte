<script lang="ts">
// Asking why, and the answer
// `askReason` opens a field before Deny goes through; `onDeny` gets what was typed. Once answered the card closes to one line: "Approved · 2s ago" or "Denied". Control it with `status`.

import { Approval } from "$lib/components/keyframery/approval"

let reason = $state<string>()

function setReason(next: typeof reason | ((previous: typeof reason) => typeof reason)) {
  reason = typeof next === "function" ? next(reason) : next
}
</script>

<div class="flex w-full max-w-[440px] flex-col gap-3">
  <Approval title="Cancel the Lisbon booking" description="Memmo Alfama, 14 to 17 March. Free to cancel until Friday." target="Press “Cancel booking”" risk="medium" askReason onDeny={(why) => setReason(why ?? "")} />
  {#if reason !== undefined}
    <p class="text-[12.5px] text-muted-foreground">Reason given: {reason || "none"}</p>
  {/if}
  <Approval title="Issue a refund" risk="high" status="approved" resolvedAt={Date.now() - 12_000} />
</div>
