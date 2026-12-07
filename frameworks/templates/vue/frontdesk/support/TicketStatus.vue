<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { Ticket } from "../data"
import { usePeopleT } from "../people-strings"
import { statusLabels } from "./ticket-values"

defineProps<{ status: Ticket["status"] }>()
const t = usePeopleT()
</script>

<template>
  <Badge :variant="status === 'resolved' ? 'success' : status === 'open' ? 'outline' : 'secondary'">{{ t(statusLabels[status]) }}</Badge>
</template>
