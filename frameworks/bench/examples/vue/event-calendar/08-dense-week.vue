<script setup lang="ts">
// Dense week
// A busy week. Overlapping appointments share the hour side by side, and an hour with more than four shows how many more.
import { EventCalendar } from "@/components/keyframery/event-calendar"
import { clinicOptions, denseEvents } from "./fixtures"
</script>

<template>
  <EventCalendar v-bind="clinicOptions" label="Outpatient appointments"
    :default-events="denseEvents" :default-selected-event-id="null" :time-event-limit="4" />
</template>
