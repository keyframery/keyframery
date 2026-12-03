<script setup lang="ts">
import { EventCalendar, type CalendarEvent } from "@/components/keyframery/event-calendar"

const events: CalendarEvent[] = [
  {
    id: "proofs", title: "Review cover proofs", allDay: false,
    start: "2026-12-03T15:00:00Z", end: "2026-12-03T16:00:00Z",
  },
]
</script>

<template>
  <EventCalendar label="Studio schedule" default-date="2026-12-03" locale="en-GB" time-zone="UTC"
    :default-events="events" :available-views="['week', 'day', 'month', 'agenda']" />
</template>
