<script setup lang="ts">
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"

import type { Order, PaymentStatus } from "../data"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ order: Order }>()

const PAYMENT: Record<PaymentStatus, { label: string; variant: "secondary" | "outline" | "destructive" | "success" }> = {
  paid: { label: "Paid", variant: "secondary" },
  pending: { label: "Payment due", variant: "outline" },
  partially_refunded: { label: "Partly refunded", variant: "outline" },
  refunded: { label: "Refunded", variant: "destructive" },
  voided: { label: "Voided", variant: "outline" },
}
const payment = computed(() => PAYMENT[props.order.payment])
const unfulfilled = computed(() => props.order.fulfilment === "unfulfilled")
</script>

<template>
  <span class="flex items-center gap-1.5">
    <Badge v-if="order.status === 'cancelled'" variant="outline" class="text-muted-foreground">Cancelled</Badge>
    <template v-else>
      <Badge :variant="payment.variant">{{ payment.label }}</Badge>
      <Badge variant="outline" :class="unfulfilled ? '' : 'text-muted-foreground'">
        <span aria-hidden="true" class="size-1.5 rounded-full" :class="unfulfilled ? 'bg-[var(--chart-4)]' : 'bg-muted-foreground/50'" />
        {{ unfulfilled ? 'Unfulfilled' : 'Fulfilled' }}
      </Badge>
    </template>
  </span>
</template>
