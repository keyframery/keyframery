<script lang="ts">
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import type { Order } from "./data"
  import { useRouter } from "./router.svelte"

  let { order, current }: { order: Order; current: "invoice" | "packing-slip" } = $props()
  const router = useRouter()
</script>

<SegmentedControl aria-label="Document" value={current} onValueChange={(v) => v && v !== current && router.navigate(`/orders/${order.number}/${v}`, { replace: true })} class="max-md:hidden [--segmented-control-height:1.5rem]">
  <SegmentedControlItem value="invoice">Invoice</SegmentedControlItem>
  <SegmentedControlItem value="packing-slip">Packing slip</SegmentedControlItem>
</SegmentedControl>
