<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"
import { useT } from "../i18n"
import type { Contact } from "../data"

defineProps<{ status: Contact["status"] }>()
const t = useT()
</script>

<template>
  <Badge :variant='status === "active" ? "success" : "secondary"'>{{ t(status === "active" ? "Active" : "Inactive") }}</Badge>
</template>
