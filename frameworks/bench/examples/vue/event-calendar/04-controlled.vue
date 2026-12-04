<script setup lang="ts">
// Controlled
// Keep the events in your own state and save each change. A change shows as pending while it saves, and one that fails rolls back and offers a retry.
import { onBeforeUnmount, ref, shallowRef } from "vue"
import { Button } from "@/components/keyframery/button"
import { EventCalendar, type CalendarChange, type CalendarEvent, type EventStatus, type Mutation } from "@/components/keyframery/event-calendar"
import { clinicEvents, clinicOptions } from "./fixtures"

function applyRecord(events: readonly CalendarEvent[], id: string, record: CalendarEvent | undefined) {
  if (!record) return events.filter((event) => event.id !== id)
  if (events.some((event) => event.id === id)) return events.map((event) => event.id === id ? record : event)
  return [...events, record]
}
const events = shallowRef(clinicEvents)
const eventStatuses = ref<Record<string, EventStatus>>({})
const failures = ref<Record<string, Mutation>>({})
const busy = ref(false)
const saves = new Map<string, ReturnType<typeof setTimeout>>()
let rangeRequest: ReturnType<typeof setTimeout> | undefined

onBeforeUnmount(() => {
  for (const timer of saves.values()) clearTimeout(timer)
  saves.clear()
  clearTimeout(rangeRequest)
})

function persist(mutation: Mutation, retry = false) {
  const { id } = mutation
  if (saves.has(id)) return false
  const before = "before" in mutation ? mutation.before : undefined
  const after = "after" in mutation ? mutation.after : undefined
  events.value = applyRecord(events.value, id, after)
  eventStatuses.value = { ...eventStatuses.value, [id]: { status: "pending" } }
  failures.value = Object.fromEntries(Object.entries(failures.value).filter(([key]) => key !== id))
  const timer = setTimeout(() => {
    if (saves.get(id) !== timer) return
    saves.delete(id)
    if (retry) {
      eventStatuses.value = Object.fromEntries(Object.entries(eventStatuses.value).filter(([key]) => key !== id))
      return
    }
    events.value = applyRecord(events.value, id, before)
    eventStatuses.value = { ...eventStatuses.value, [id]: { status: "failed", message: "The last change could not be saved." } }
    failures.value = { ...failures.value, [id]: mutation }
  }, 500)
  saves.set(id, timer)
  return true
}
function save(_events: readonly CalendarEvent[], details: CalendarChange) {
  if (!persist(details.mutation)) details.cancel()
}
function fetchRange() {
  clearTimeout(rangeRequest)
  busy.value = true
  rangeRequest = setTimeout(() => { busy.value = false }, 350)
}
</script>

<template>
  <div class="grid w-full gap-3">
    <EventCalendar
      v-bind="clinicOptions" :default-events="undefined" label="Clinic schedule with saving" :events="events"
      :event-statuses="eventStatuses" :busy="busy"
      :can-edit-event="(_, event) => !event || !saves.has(event.id)"
      @events-change="save" @visible-range-change="fetchRange"
    />
    <div class="grid gap-2" aria-live="polite">
      <div v-for="mutation in Object.values(failures)" :key="mutation.id" class="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <p class="text-sm">Couldn’t save {{ 'after' in mutation ? mutation.after.title : mutation.before.title }}. The previous schedule was restored.</p>
        <Button type="button" @click="persist(mutation, true)">Retry save</Button>
      </div>
    </div>
  </div>
</template>
