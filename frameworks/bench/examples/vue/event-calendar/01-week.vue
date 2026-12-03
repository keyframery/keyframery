<script setup lang="ts">
import { EventCalendar } from "@/components/keyframery/event-calendar"
import { clinicOptions } from "./fixtures"
</script>

<template>
  <EventCalendar v-bind="clinicOptions" />
</template>
