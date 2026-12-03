<script setup lang="ts">
import { computed } from "vue"
import { entryLabel, type CalendarChoice, type EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import { isTimeZone, safeLink } from "@/components/keyframery/core/event-calendar-date-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import EventCalendarDetails from "./EventCalendarDetails.vue"
import EventCalendarStatus from "./EventCalendarStatus.vue"
import { keyClass, primary } from "./styles"

const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel> }>()
const record = computed(() => props.model.overlayEvent)
const input = (event: Event) => ({ reason: "event-press", event })
const href = computed(() => safeLink(record.value?.url))
const categories = computed(() => {
  const event = record.value
  if (!event) return []
  return [
    props.state.options.categories?.find((item) => item.id === event.categoryId),
    props.state.options.calendars?.find((item) => item.id === event.calendarId),
  ].filter((item): item is CalendarChoice => Boolean(item))
})
const status = computed(() => record.value && props.state.options.eventStatuses?.[record.value.id])
function label(zone: string) {
  const event = record.value
  return event && entryLabel({ ...event, title: "" }, zone, props.model.locale, props.state.options.hourCycle).replace(/ · $/, "")
}
</script>

<template>
  <EventCalendarDetails v-if="record" class="grid gap-3 text-[13px]">
    <div v-if="categories.length" class="flex flex-wrap gap-1.5 text-[11px] font-medium text-muted-foreground">
      <span v-for="choice in categories" :key="choice.id + choice.label" class="rounded-full bg-accent px-2 py-0.5">{{ choice.label }}</span>
    </div>
    <p class="text-xs text-muted-foreground">{{ label(state.timeZone) }}</p>
    <p v-if="!record.allDay && record.timeZone && record.timeZone !== state.timeZone && isTimeZone(record.timeZone)" class="text-xs text-muted-foreground">{{ label(record.timeZone) }}</p>
    <div data-agent-hidden class="grid gap-2 empty:hidden">
      <p v-if="record.location">{{ record.location }}</p>
      <p v-if="record.description" class="whitespace-pre-wrap break-words text-muted-foreground">{{ record.description }}</p>
      <ul v-if="record.guests?.length" class="grid gap-1"><li v-for="guest in record.guests" :key="guest.id">{{ guest.label }}</li></ul>
      <a v-if="href" :href="href" class="underline underline-offset-2">Event link</a>
    </div>
    <EventCalendarStatus v-if="status" class="text-xs">{{ status.message ?? (status.status === "pending" ? "Saving…" : "Couldn't save the event.") }}</EventCalendarStatus>
    <div v-if="state.options.editable !== false" class="flex flex-wrap gap-2">
      <button v-if="state.options.canEditEvent?.('update', record) !== false" type="button" :class="primary" @click="state.api.edit(record.id)">Edit time</button>
      <button v-if="state.options.canEditEvent?.('move', record) !== false" type="button" :class="keyClass" @click="state.api.editOnGrid(record.id, 'move')">Move</button>
      <template v-if="state.options.canEditEvent?.('resize', record) !== false">
        <button type="button" :class="keyClass" @click="state.api.editOnGrid(record.id, 'start')">Resize start</button>
        <button type="button" :class="keyClass" @click="state.api.editOnGrid(record.id, 'end')">Resize end</button>
      </template>
      <button v-if="state.options.canEditEvent?.('remove', record) !== false" type="button" :class="keyClass" @click="state.api.requestRemove(record, input($event))">Delete</button>
      <button v-if="record.occurrence && state.options.onEditSeriesRequest" type="button" :class="keyClass" @click="state.api.editSeries(record, input($event))">Edit series</button>
    </div>
  </EventCalendarDetails>
</template>
