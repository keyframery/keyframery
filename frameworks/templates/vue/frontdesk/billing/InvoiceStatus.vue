<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { Invoice } from "../data"
import { invoiceStatuses, usePeopleT } from "../people-strings"

defineProps<Pick<Invoice, "status">>()
const t = usePeopleT()
</script>

<template>
  <Badge :variant="status === 'paid' ? 'success' : status === 'overdue' ? 'destructive' : status === 'draft' ? 'outline' : 'secondary'">{{ t(invoiceStatuses[status]) }}</Badge>
</template>
