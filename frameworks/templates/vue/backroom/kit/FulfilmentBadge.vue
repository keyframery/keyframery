<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"
import type { Order } from "../data"
import { computed } from "vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ order: Order }>()
const open = computed(() => props.order.fulfilment === "unfulfilled")
</script>

<template>
  <Badge v-if="order.status === 'cancelled'" variant="outline" class="text-muted-foreground">Cancelled</Badge>
  <Badge v-else variant="outline" :class="open ? '' : 'text-muted-foreground'">
    <span aria-hidden="true" class="size-1.5 rounded-full" :class="open ? 'bg-[var(--chart-4)]' : 'bg-muted-foreground/50'" />
    {{ open ? 'Unfulfilled' : 'Fulfilled' }}
  </Badge>
</template>
