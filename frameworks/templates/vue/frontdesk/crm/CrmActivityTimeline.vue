<script setup lang="ts">
import { CalendarDays, NotebookPen, Phone } from "@lucide/vue"
import { computed } from "vue"

import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "@/components/keyframery/timeline"

import type { Activity } from "../data"
import { date } from "../format"
import { useLanguage, useT, type Message } from "../i18n"
import { InlineLink } from "../kit"

const props = defineProps<{ rows: Activity[] }>()
const readerLanguage = useLanguage()
const t = useT()

const activityTypes = {
  call: { label: "Call", icon: Phone },
  meeting: { label: "Meeting", icon: CalendarDays },
  note: { label: "Note", icon: NotebookPen },
} satisfies Record<Activity["type"], { label: Message; icon: typeof Phone }>

const ordered = computed(() => [...props.rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
const urlFor = (id: string) => "/crm/activities/" + encodeURIComponent(id)
</script>

<template>
  <p v-if="!rows.length" class="py-2 text-[13px] text-muted-foreground">{{ t("No activity has been logged yet.") }}</p>
  <Timeline v-else :aria-label='t("Activities")'>
      <template v-for="(activity) in ordered" :key="activity.id"><TimelineItem :value="activity.id" class="max-sm:grid-cols-[20px_minmax(0,1fr)]">
          <TimelineMarker />
          <TimelineConnector class="rtl:start-[17.5px] rtl:left-auto" />
          <TimelineTitle><InlineLink :to="urlFor(activity.id)" class="max-w-full whitespace-normal text-start">{{ activity.title }}</InlineLink></TimelineTitle>
          <TimelineTime class="max-sm:col-start-2 max-sm:row-start-2 max-sm:text-start">{{ t(activityTypes[activity.type].label) }} · {{ date(activity.createdAt, readerLanguage) }}</TimelineTime>
          <template v-if="activity.body"><TimelineDescription class="max-sm:row-start-3 break-words">{{ activity.body }}</TimelineDescription></template>
        </TimelineItem></template>
    </Timeline>
</template>
