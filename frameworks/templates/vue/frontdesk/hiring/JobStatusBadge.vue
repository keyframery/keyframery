<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { Job } from "../data"
import { useT } from "../i18n"
import { jobStatusName } from "./hiring-data"

defineProps<{ status: Job["status"] }>()
const t = useT()
</script>

<template>
  <Badge :variant="status === 'open' ? 'success' : status === 'draft' ? 'secondary' : 'outline'" class="whitespace-nowrap">{{ t(jobStatusName[status]) }}</Badge>
</template>
