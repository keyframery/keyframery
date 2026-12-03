<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import type { PayoutStatus } from "./data"
  import { PAYOUT_STATUS } from "./payout-format"

  let { status }: { status: PayoutStatus } = $props()
</script>

{#if status === "paid"}
  <Badge variant="secondary">Paid</Badge>
{:else}
  <Badge variant="outline">
    <span
      aria-hidden="true"
      class={status === "in_transit" ? "size-1.5 rounded-full bg-[var(--chart-1)]" : "size-1.5 rounded-full bg-muted-foreground/50"}
    ></span>
    {PAYOUT_STATUS[status].label}
  </Badge>
{/if}
