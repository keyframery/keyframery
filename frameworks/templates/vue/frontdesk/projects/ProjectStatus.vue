<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { Project } from "../data"
import { projectStatuses } from "../projects-kit"
import { useProjectsT } from "../projects-strings"

defineOptions({ inheritAttrs: false })
defineProps<{ status: Project["status"] }>()
const t = useProjectsT()
</script>

<template>
  <Badge
    :variant="status === 'complete' ? 'success' : status === 'planning' ? 'outline' : 'secondary'"
    :class="status === 'active'
      ? '[--badge-face:color-mix(in_oklab,var(--chart-1)_12%,var(--card))]'
      : status === 'on-hold' ? '[--badge-face:color-mix(in_oklab,var(--chart-4)_14%,var(--card))]' : undefined"
  >
    {{ t(projectStatuses[status]) }}
  </Badge>
</template>
