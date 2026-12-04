<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { PayoutStatus } from "../data"
import { PAYOUT_STATUS } from "./payout-data"

defineOptions({ inheritAttrs: false })
defineProps<{ status: PayoutStatus }>()
</script>

<template>
  <Badge v-if="status === 'paid'" variant="secondary">Paid</Badge>
  <Badge v-else variant="outline">
    <span aria-hidden="true" :class="status === 'in_transit' ? 'size-1.5 rounded-full bg-[var(--chart-1)]' : 'size-1.5 rounded-full bg-muted-foreground/50'" />
    {{ PAYOUT_STATUS[status].label }}
  </Badge>
</template>
