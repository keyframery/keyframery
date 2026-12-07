<script setup lang="ts">
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"

import { leadStatuses } from "../crm-lead"
import type { Lead } from "../data"
import { useT } from "../i18n"

const props = defineProps<{ status: Lead["status"] }>()
const t = useT()
const variant = computed(() => props.status === "converted" || props.status === "qualified" ? "success" : props.status === "unqualified" ? "outline" : "secondary")
</script>

<template>
  <Badge :variant="variant">{{ t(leadStatuses[status]) }}</Badge>
</template>
