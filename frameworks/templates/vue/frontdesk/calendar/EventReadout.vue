<script setup lang="ts">
/* The readout over a drag or keyboard move: the new range, then its length and how far it moved. */
import type { Ghost } from "@/components/keyframery/core/event-calendar-model-core"
import { cn } from "@/lib/utils"
import { tagClass } from "@/components/keyframery/event-calendar/styles"

import { useCalendarCopy } from "../calendar"

const copy = useCalendarCopy()
defineProps<{ ghost: Ghost; class?: string }>()
</script>

<template>
  <span aria-hidden="true" data-slot="event-calendar-readout" :data-invalid="ghost.message ? 'true' : 'false'" :class="cn(tagClass, $props.class)">
    <span dir="auto" class="text-start font-semibold tabular-nums">{{ ghost.readout.range }}</span>
    <span dir="auto" class="text-start tabular-nums opacity-75">{{ ghost.message ? copy(ghost.message) : ghost.readout.detail }}</span>
  </span>
</template>
