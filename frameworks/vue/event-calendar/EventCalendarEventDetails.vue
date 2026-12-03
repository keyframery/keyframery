<script setup lang="ts">
/* Colour and title, the time, the calendar and category, then what you can do. */
import { computed, type CSSProperties } from "vue"
import type { EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import { safeLink } from "@/components/keyframery/core/event-calendar-date-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { PopoverTitle } from "@/components/keyframery/popover"
import { cn } from "@/lib/utils"
import EventCalendarDetails from "./EventCalendarDetails.vue"
import EventCalendarDetailsActions from "./EventCalendarDetailsActions.vue"
import EventCalendarStatus from "./EventCalendarStatus.vue"
import { longWhen, when } from "./format"
import { eventCalendarPress } from "./styles"

const props = defineProps<{
  state: EventCalendarState; model: ReturnType<typeof calendarModel>
  /** Title the details with the popover's own title, a close key beside it. */
  titled?: boolean; closable?: boolean; inlineRemove?: boolean
}>()
const emit = defineEmits<{ close: [] }>()
const record = computed(() => props.model.overlayEvent)
const href = computed(() => safeLink(record.value?.url))
const category = computed(() => props.state.options.categories?.find((item) => item.id === record.value?.categoryId))
const calendar = computed(() => props.state.options.calendars?.find((item) => item.id === record.value?.calendarId))
const style = computed<CSSProperties>(() => ({ "--ec-c": category.value?.color ?? calendar.value?.color ?? "var(--muted-foreground)" }))
const status = computed(() => record.value && props.state.options.eventStatuses?.[record.value.id])
const sourceZone = computed(() => {
  const event = record.value
  return event && !event.allDay && event.timeZone && event.timeZone !== props.state.timeZone ? event.timeZone : undefined
})
</script>

<template>
  <EventCalendarDetails v-if="record" class="grid gap-3 text-[13px]" :style="style">
    <div v-if="titled" class="flex items-start gap-2.5">
      <span aria-hidden="true" class="mt-[6px] size-2.5 shrink-0 rounded-full bg-[var(--ec-c)]" />
      <PopoverTitle class="min-w-0 flex-1 text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] break-words">{{ record.title }}</PopoverTitle>
      <button
        v-if="closable" type="button" aria-label="Close event details" @click="emit('close')"
        :class="cn('-me-1.5 -mt-1 inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground', eventCalendarPress)"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>
    </div>
    <div :class="cn('grid gap-1', titled && 'ps-5')">
      <p class="text-[13px] leading-[1.35] font-medium tabular-nums" dir="auto">{{ longWhen(record, state.timeZone, model.locale, state.options.hourCycle) }}<span v-if="!record.allDay" class="ms-1.5 text-xs font-normal text-muted-foreground">{{ model.zoneLabel }}</span></p>
      <p v-if="sourceZone" class="text-xs text-muted-foreground tabular-nums" dir="auto">{{ when(record, sourceZone, model.locale, state.options.hourCycle) }} · {{ sourceZone.split("/").pop()?.replaceAll("_", " ") }}</p>
    </div>
    <div v-if="category || calendar" :class="cn('flex flex-wrap gap-1.5', titled && 'ps-5')">
      <span v-if="calendar" class="inline-flex h-6 items-center rounded-full bg-accent px-2.5 text-[11.5px] font-medium text-muted-foreground">{{ calendar.label }}</span>
      <span v-if="category" class="inline-flex h-6 items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--ec-c)_14%,transparent)] px-2.5 text-[11.5px] font-medium text-[color:color-mix(in_oklab,var(--ec-c)_60%,var(--foreground))]">
        <span aria-hidden="true" class="size-1.5 rounded-full bg-[var(--ec-c)]" />{{ category.label }}</span>
    </div>
    <div data-agent-hidden="" :class="cn('grid gap-2 empty:hidden', titled && 'ps-5')">
      <p v-if="record.location">{{ record.location }}</p>
      <p v-if="record.description" class="whitespace-pre-wrap break-words text-muted-foreground">{{ record.description }}</p>
      <ul v-if="record.guests?.length" class="grid gap-1"><li v-for="guest in record.guests" :key="guest.id">{{ guest.label }}</li></ul>
      <a v-if="href" :href="href" class="underline underline-offset-2">Event link</a>
    </div>
    <EventCalendarStatus v-if="status" class="text-xs">{{ status.message ?? (status.status === "pending" ? "Saving…" : "Couldn't save the event.") }}</EventCalendarStatus>
    <EventCalendarDetailsActions v-if="state.options.editable !== false" :state="state" :model="model" :event="record" :indent="titled" :inline-remove="inlineRemove" />
  </EventCalendarDetails>
</template>
