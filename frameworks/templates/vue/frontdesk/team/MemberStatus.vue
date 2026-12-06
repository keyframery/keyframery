<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { Member } from "../data"
import { usePeopleT } from "../people-strings"

defineProps<{ status: Member["status"] }>()
const t = usePeopleT()
const statuses = { active: "Active", invited: "Invited", unverified: "Unverified" } as const
</script>

<template>
  <Badge :variant="status === 'active' ? 'success' : 'secondary'">{{ t(statuses[status]) }}</Badge>
</template>
