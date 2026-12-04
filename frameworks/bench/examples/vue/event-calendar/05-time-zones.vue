<script setup lang="ts">
// Time zones
// Show the same events in another time zone. Times follow the zone you pick, and the night the clocks change keeps its repeated hour.
import { EventCalendar, type CalendarEvent } from "@/components/keyframery/event-calendar"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { clinicOptions } from "./fixtures"

const events: CalendarEvent[] = [
  { id: "night-shift", title: "Night shift", allDay: true, start: "2026-11-01", end: "2026-11-02", categoryId: "team" },
  { id: "first-rounds", title: "Rounds before clock change", allDay: false, start: "2026-11-01T01:15:00-04:00", end: "2026-11-01T01:45:00-04:00", timeZone: "America/New_York", categoryId: "review" },
  { id: "second-rounds", title: "Rounds after clock change", allDay: false, start: "2026-11-01T01:15:00-05:00", end: "2026-11-01T01:45:00-05:00", timeZone: "America/New_York", categoryId: "consult" },
  { id: "remote-review", title: "Inter-site review", allDay: false, start: "2026-11-01T14:00:00+05:30", end: "2026-11-01T15:00:00+05:30", timeZone: "Asia/Kolkata", categoryId: "assessment" },
]
import { ref } from "vue"

const zones = [{ value: "America/New_York", label: "New York" }, { value: "Asia/Kolkata", label: "Kolkata" }]
const timeZone = ref("America/New_York")
</script>

<template>
  <div class="grid w-full gap-3">
    <div class="flex w-fit items-center gap-3 text-sm">
      <span id="display-zone">Display zone</span>
      <Select :value="timeZone" :items="zones" @value-change="(zone) => { if (zone) timeZone = zone as string }">
        <SelectTrigger aria-labelledby="display-zone" class="w-40"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="zone in zones" :key="zone.value" :value="zone.value"><SelectItemText>{{ zone.label }}</SelectItemText><SelectItemIndicator /></SelectItem>
        </SelectContent>
      </Select>
    </div>
    <EventCalendar
      :key="timeZone" label="Overnight care" default-date="2026-11-01" default-view="day" locale="en-US"
      hour-cycle="h23" :time-zone="timeZone" initial-now="2026-11-01T06:15:00Z"
      :initial-scroll-time="timeZone === 'Asia/Kolkata' ? '10:00' : '00:00'" :default-events="events" :categories="clinicOptions.categories"
    />
  </div>
</template>
