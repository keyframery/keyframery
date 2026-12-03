<script setup lang="ts">
import { EventCalendar } from "@/components/keyframery/event-calendar"
import { clinicOptions, denseEvents } from "./fixtures"
</script>

<template>
  <EventCalendar v-bind="clinicOptions" label="Outpatient appointments"
    :default-events="denseEvents" :default-selected-event-id="null" :time-event-limit="4" />
</template>
