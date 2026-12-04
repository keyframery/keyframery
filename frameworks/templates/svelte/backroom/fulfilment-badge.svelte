<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import { cn } from "$lib/utils"
  import type { Order } from "./data"

  let { order }: { order: Order } = $props()
  let open = $derived(order.fulfilment === "unfulfilled")
</script>

{#if order.status === "cancelled"}
  <Badge variant="outline" class="text-muted-foreground">Cancelled</Badge>
{:else}
  <Badge variant="outline" class={open ? "" : "text-muted-foreground"}>
    <span aria-hidden="true" class={cn("size-1.5 rounded-full", open ? "bg-[var(--chart-4)]" : "bg-muted-foreground/50")}></span>
    {open ? "Unfulfilled" : "Fulfilled"}
  </Badge>
{/if}
