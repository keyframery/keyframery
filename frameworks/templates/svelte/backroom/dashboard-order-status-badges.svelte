<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import type { Order } from "./data"
  import { PAYMENT } from "./kit"

  let { order }: { order: Order } = $props()
  let payment = $derived(PAYMENT[order.payment])
  let unfulfilled = $derived(order.fulfilment === "unfulfilled")
</script>

<span class="flex items-center gap-1.5">
  {#if order.status === "cancelled"}
    <Badge variant="outline" class="text-muted-foreground">Cancelled</Badge>
  {:else}
    <Badge variant={payment.variant}>{payment.label}</Badge>
    <Badge variant="outline" class={unfulfilled ? "" : "text-muted-foreground"}>
      <span aria-hidden="true" class={`size-1.5 rounded-full ${unfulfilled ? "bg-[var(--chart-4)]" : "bg-muted-foreground/50"}`}></span>
      {unfulfilled ? "Unfulfilled" : "Fulfilled"}
    </Badge>
  {/if}
</span>
