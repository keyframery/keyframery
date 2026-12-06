<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"
import type { Subscription } from "../data"
import { usePeopleT } from "../people-strings"
import { statuses } from "./subscription-values"

defineProps<{ status: Subscription["status"] }>()
const t = usePeopleT()
</script>

<template>
  <Badge :variant="status === 'active' ? 'success' : status === 'canceled' ? 'secondary' : 'outline'">
      {{ t(statuses[status]) }}
    </Badge>
</template>
