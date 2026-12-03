<script setup lang="ts">
import { EventCalendar } from "@/components/keyframery/event-calendar"
import { editorialOptions } from "./fixtures"
</script>

<template>
  <EventCalendar v-bind="editorialOptions" />
</template>
