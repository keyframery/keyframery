<script setup lang="ts">
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import type { Order } from "../data"
import { useRouter } from "../router"

type DocumentKind = "invoice" | "packing-slip"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ order: Order; current: DocumentKind }>()
const router = useRouter()

function switchTo(value: string | null) {
  if ((value === "invoice" || value === "packing-slip") && value !== props.current) {
    router.navigate(`/orders/${props.order.number}/${value}`, { replace: true })
  }
}
</script>

<template>
  <SegmentedControl
    aria-label="Document"
    :value="current"
    @value-change="switchTo"
    class="max-md:hidden [--segmented-control-height:1.5rem]"
  >
    <SegmentedControlItem value="invoice">Invoice</SegmentedControlItem>
    <SegmentedControlItem value="packing-slip">Packing slip</SegmentedControlItem>
  </SegmentedControl>
</template>
