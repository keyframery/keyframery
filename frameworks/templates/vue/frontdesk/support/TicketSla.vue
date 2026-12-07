<script setup lang="ts">
import { CircleCheck, Clock3 } from "@lucide/vue"
import { computed } from "vue"

import type { Ticket } from "../data"
import { useLanguage } from "../i18n"
import { icon } from "../kit"
import { duration, usePeopleT } from "../people-strings"
import { ticketSla } from "../ticket-metrics"

const props = defineProps<{ ticket: Ticket; now: number }>()
const t = usePeopleT()
const language = useLanguage()
const sla = computed(() => ticketSla(props.ticket, props.now))
const remaining = computed(() => duration(Math.ceil((Date.parse(props.ticket.slaDueAt) - props.now) / 60_000), t, language.value))
</script>

<template>
  <span v-if="sla === 'none'" class="text-muted-foreground">—</span>
  <span v-else-if="sla === 'met'" class="inline-flex items-center gap-1.5 text-muted-foreground"><CircleCheck v-bind="icon" class="size-3.5" />{{ t("On time") }}</span>
  <span v-else-if="sla === 'breached'" class="inline-flex items-center gap-1.5 text-destructive"><Clock3 v-bind="icon" class="size-3.5" />{{ t("Breached") }}</span>
  <span v-else class="inline-flex items-center gap-1.5 whitespace-nowrap text-amber-700 tabular-nums dark:text-amber-400"><Clock3 v-bind="icon" class="size-3.5" />{{ t("{time} left", { time: remaining }) }}</span>
</template>
