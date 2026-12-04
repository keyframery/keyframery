<script setup lang="ts">
// Drag and keyboard
// Move or resize an appointment with the pointer, or select it and use the arrow keys. `validate` keeps every change inside the clinic day, and `allowOverlap={false}` stops double bookings.
import { EventCalendar, type CalendarEvent, type Mutation } from "@/components/keyframery/event-calendar"
import { clinicDate, clinicOptions } from "./fixtures"

const visits: CalendarEvent[] = [
  { id: "hearing", title: "Hearing assessment", allDay: false, start: "2026-12-03T14:00:00Z", end: "2026-12-03T15:00:00Z" },
  { id: "referral", title: "Referral consultation", allDay: false, start: "2026-12-03T16:15:00Z", end: "2026-12-03T17:00:00Z" },
]

function validateHours(mutation: Mutation) {
  if (mutation.kind === "remove" || mutation.after.allDay) return true as const
  const start = Date.parse(mutation.after.start)
  const end = Date.parse(mutation.after.end)
  const day = new Date(start).toISOString().slice(0, 10)
  if (start < Date.parse(day + "T14:00:00Z") || end > Date.parse(day + "T23:00:00Z")) {
    return { message: "Appointments must be within the 9 AM to 6 PM clinic day." }
  }
  return true as const
}
</script>

<template>
  <EventCalendar
    v-bind="clinicOptions" label="Consultation bookings" default-view="day" :default-events="visits"
    :default-selected-event-id="null" :min-date="clinicDate" max-date="2026-12-04"
    :allow-overlap="false" :snap-minutes="15" :validate="validateHours"
  />
</template>
