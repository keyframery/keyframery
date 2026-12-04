<script setup lang="ts">
// Month
// An editorial calendar by month. A day with more events than fit shows how many more.
import { EventCalendar } from "@/components/keyframery/event-calendar"
import { editorialOptions } from "./fixtures"
</script>

<template>
  <EventCalendar v-bind="editorialOptions" />
</template>
