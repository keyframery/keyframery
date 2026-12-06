<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import { companyStatuses } from "../crm-company"
import type { Company } from "../data"
import { useT } from "../i18n"
defineProps<{ status: Company["status"] }>()
const t = useT()
</script>

<template>
  <Badge :variant="status === 'customer' ? 'success' : status === 'prospect' ? 'secondary' : 'outline'">{{ t(companyStatuses[status]) }}</Badge>
</template>
