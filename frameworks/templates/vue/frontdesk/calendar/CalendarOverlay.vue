<script setup lang="ts">
import { computed } from "vue"
import type { ChangeDetails } from "@ui-sdk/core"
import { calendarSettings, type EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { Calendar, CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious } from "@/components/keyframery/calendar"
import { Checkbox } from "@/components/keyframery/checkbox"
import { Dialog, DialogContent, DialogTitle } from "@/components/keyframery/dialog"
import { Popover, PopoverContent, PopoverTitle } from "@/components/keyframery/popover"
import EventCalendarCard from "./EventCard.vue"
import EventCalendarDetailsPopover from "./EventDetailsPopover.vue"
import EventCalendarEventDetails from "./EventDetails.vue"
import EventCalendarFocusInside from "@/components/keyframery/event-calendar/EventCalendarFocusInside.vue"
import EventCalendarForm from "./CalendarEditor.vue"
import EventCalendarOverflow from "@/components/keyframery/event-calendar/EventCalendarOverflow.vue"
import EventCalendarRemoveConfirm from "./RemoveEventConfirm.vue"
import { eventAnchor } from "@/components/keyframery/event-calendar/format"
import { useCalendarCopy } from "../calendar"

type Anchors = { date: () => HTMLElement | null; filters: () => HTMLElement | null; frame: () => HTMLElement | null }
const copy = useCalendarCopy()
const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel>; anchors: Anchors }>()
const overlay = computed(() => props.state.overlay)
const presentation = computed(() => props.state.options.presentation)
const details = computed(() => {
  const layer = overlay.value
  return layer?.kind === "details" || layer?.kind === "remove" && layer.from === "details"
})
const mode = computed(() => {
  const layer = overlay.value
  if (!layer) return null
  if (details.value && (!props.model.overlayEvent || presentation.value === "panel")) return null
  if (details.value && presentation.value !== "dialog") return "details"
  if (layer.kind === "remove" && layer.from === "event") return "remove"
  if (layer.kind === "date" || layer.kind === "filters") return "popover"
  return "dialog"
})
/* A removal asked for on the event itself (the Delete key, or an agent) asks beside its card. */
const eventCard = eventAnchor(() => props.anchors.frame(), () => props.state.overlay?.kind === "remove" ? props.state.overlay.event.id : undefined)
const trigger = { getBoundingClientRect: () => (overlay.value?.kind === "date" ? props.anchors.date() : props.anchors.filters())?.getBoundingClientRect() ?? new DOMRect() }
const weekStartsOn = computed(() => calendarSettings(props.state.options, props.state.inheritedLocale).weekStartsOn)
const title = computed(() => {
  const layer = overlay.value
  if (layer?.kind === "details") return props.model.overlayEvent?.title
  if (layer?.kind === "overflow") return copy("Events on {date}", { date: layer.date })
  return layer?.kind === "editor" && layer.editor.id ? copy("Edit event") : copy("New event")
})
function close() {
  props.state.api.setOverlay(null)
}
function dialogChange(open: boolean) {
  if (!open && props.state.overlay?.kind !== "remove") close()
}
function chooseDate(date: unknown, change: ChangeDetails) {
  if (typeof date === "string" && props.state.api.setDate(date, { reason: "date-select", event: change.event }).accepted) close()
}
</script>

<template>
  <EventCalendarDetailsPopover v-if="mode === 'details'" :state="state" :model="model" :frame="anchors.frame" />
  <EventCalendarRemoveConfirm v-else-if="mode === 'remove'" :state="state" :model="model" :anchor="eventCard" />
  <Popover v-else-if="mode === 'popover' && overlay" :open="true" @open-change="(open: boolean) => { if (!open) close() }">
    <PopoverContent :anchor="trigger" side="bottom" align="start" :class="overlay.kind === 'date' ? 'w-auto p-2' : 'w-60'">
      <PopoverTitle :class="overlay.kind === 'date' ? 'sr-only' : 'text-[13px]'">{{ copy(overlay.kind === "date" ? "Go to date" : "Calendars") }}</PopoverTitle>
      <EventCalendarFocusInside v-if="overlay.kind === 'date'">
        <Calendar
          :value="state.date" :locale="model.locale" :min="state.options.minDate" :max="state.options.maxDate" :week-starts-on="weekStartsOn"
          @value-change="chooseDate"
        >
          <CalendarHeader>
            <CalendarPrevious :aria-label="copy('Previous month')" />
            <CalendarHeading />
            <CalendarNext :aria-label="copy('Next month')" />
          </CalendarHeader>
          <div class="flex gap-4"><CalendarGrid :offset="0" /></div>
        </Calendar>
      </EventCalendarFocusInside>
      <EventCalendarFocusInside v-else>
        <div class="grid gap-2.5 pt-1 text-[13px]">
          <label v-for="choice in state.options.calendars" :key="choice.id" class="flex cursor-pointer items-center gap-2.5">
            <Checkbox
              :checked="state.visibleCalendarIds === null || state.visibleCalendarIds.includes(choice.id)"
              @checked-change="(_: unknown, change: ChangeDetails) => state.api.toggleCalendar(choice.id, { reason: 'filter-change', event: change.event })"
            />
            {{ choice.label }}
          </label>
        </div>
      </EventCalendarFocusInside>
    </PopoverContent>
  </Popover>
  <Dialog
    v-else-if="mode === 'dialog' && overlay" :open="true" @open-change="dialogChange"
    :modal="!details || state.compact || presentation === 'dialog'"
  >
    <DialogContent class="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
      <DialogTitle>{{ title }}</DialogTitle>
      <EventCalendarOverflow v-if="overlay.kind === 'overflow'" class="grid max-h-72 gap-1.5 overflow-y-auto">
        <EventCalendarCard v-for="item in model.overlayCards" :key="item.key" :item="item" :state="state" />
      </EventCalendarOverflow>
      <EventCalendarEventDetails v-if="details" :state="state" :model="model" />
      <EventCalendarForm v-if="overlay.kind === 'editor'" :key="overlay.editor.id ?? 'new'" :state="state" :draft="overlay.editor.draft" />
    </DialogContent>
  </Dialog>
</template>
