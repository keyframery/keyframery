<script setup lang="ts">
import type { Ticket } from "../data"
import { usePeopleT } from "../people-strings"
import { priorityLabels } from "./ticket-values"

defineProps<{ value: Ticket["priority"] }>()
const t = usePeopleT()
const colors = { urgent: "bg-destructive", high: "bg-amber-500", normal: "bg-foreground/35", low: "bg-foreground/20" }
</script>

<template>
  <span class="inline-flex items-center gap-1.5"><span aria-hidden :class="`size-1.5 rounded-full ${colors[value]}`" />{{ t(priorityLabels[value]) }}</span>
</template>
