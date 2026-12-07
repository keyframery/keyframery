<script setup lang="ts">
/* Colour and title, the time, the calendar and category, then what you can do. */
import { computed, type CSSProperties } from "vue"
import type { CalendarEvent, EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { PopoverTitle } from "@/components/keyframery/popover"
import { cn } from "@/lib/utils"
import EventCalendarDetails from "@/components/keyframery/event-calendar/EventCalendarDetails.vue"
import EventCalendarDetailsActions from "./EventActions.vue"
import { longWhen, when } from "@/components/keyframery/event-calendar/format"
import { eventCalendarPress } from "@/components/keyframery/event-calendar/styles"
import { useCalendarCopy } from "../calendar"

const copy = useCalendarCopy()
const props = defineProps<{
  state: EventCalendarState; model: ReturnType<typeof calendarModel>
  /** Title the details with the popover's own title, a close key beside it. */
  titled?: boolean; closable?: boolean; inlineRemove?: boolean
}>()
const emit = defineEmits<{ close: [] }>()
const record = computed(() => props.model.overlayEvent)
const calendar = computed(() => props.state.options.calendars?.find((item) => item.id === record.value?.calendarId))
const style = computed<CSSProperties>(() => ({ "--ec-c": calendar.value?.color ?? "var(--muted-foreground)" }))
const sourceZone = computed(() => {
  const event = record.value
  return event && !event.allDay && event.timeZone && event.timeZone !== props.state.timeZone ? event.timeZone : undefined
})
function localWhen(event: CalendarEvent) {
  const time = longWhen(event, props.state.timeZone, props.model.locale, props.state.options.hourCycle)
  return time.replace(/ · All day$/, () => " · " + copy("All day"))
}
</script>

<template>
  <EventCalendarDetails v-if="record" class="grid gap-3 text-[13px]" :style="style">
    <div v-if="titled" class="flex items-start gap-2.5">
      <span aria-hidden="true" class="mt-[6px] size-2.5 shrink-0 rounded-full bg-[var(--ec-c)]" />
      <PopoverTitle class="min-w-0 flex-1 text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] break-words">{{ record.title }}</PopoverTitle>
      <button
        v-if="closable" type="button" :aria-label="copy('Close event details')" @click="emit('close')"
        :class="cn('-me-1.5 -mt-1 inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground', eventCalendarPress)"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>
    </div>
    <div :class="cn('grid gap-1', titled && 'ps-5')">
      <p class="text-[13px] leading-[1.35] font-medium tabular-nums" dir="auto">{{ localWhen(record) }}<span v-if="!record.allDay" class="ms-1.5 text-xs font-normal text-muted-foreground">{{ model.zoneLabel }}</span></p>
      <p v-if="sourceZone" class="text-xs text-muted-foreground tabular-nums" dir="auto">{{ when(record, sourceZone, model.locale, state.options.hourCycle) }} · {{ sourceZone.split("/").pop()?.replaceAll("_", " ") }}</p>
    </div>
    <div v-if="calendar" :class="cn('flex flex-wrap gap-1.5', titled && 'ps-5')">
      <span class="inline-flex h-6 items-center rounded-full bg-accent px-2.5 text-[11.5px] font-medium text-muted-foreground"><bdi>{{ calendar.label }}</bdi></span>
    </div>
    <div data-agent-hidden="" :class="cn('grid gap-2 empty:hidden', titled && 'ps-5')">
      <p v-if="record.location">{{ record.location }}</p>
      <p v-if="record.description" class="whitespace-pre-wrap break-words text-muted-foreground">{{ record.description }}</p>
      <ul v-if="record.guests?.length" class="grid gap-1"><li v-for="guest in record.guests" :key="guest.id">{{ guest.label }}</li></ul>
    </div>
    <EventCalendarDetailsActions v-if="state.options.editable !== false" :state="state" :model="model" :event="record" :indent="titled" :inline-remove="inlineRemove" />
  </EventCalendarDetails>
</template>
