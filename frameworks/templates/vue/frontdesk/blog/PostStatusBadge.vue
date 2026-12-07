<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { Post } from "../data"
import { useT } from "../i18n"
import { postStatusName } from "./post-data"

defineProps<{ status: Post["status"] }>()
const t = useT()
</script>

<template>
  <Badge :variant="status === 'published' ? 'success' : status === 'scheduled' ? 'outline' : 'secondary'" class="whitespace-nowrap">{{ t(postStatusName[status]) }}</Badge>
</template>
