<script setup lang="ts">
import { computed } from "vue"
import { Badge } from "@/components/keyframery/badge"
import type { Order } from "../data"
import { PAYMENT } from "../kit"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ order: Order }>()
const payment = computed(() => PAYMENT[props.order.payment])
</script>

<template>
  <Badge :variant="payment.variant">{{ payment.label }}</Badge>
</template>
