<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue"
import type { ChangeDetails } from "@ui-sdk/core"
import { calendarViews, type EventCalendarState, type View } from "@/components/keyframery/core/event-calendar-core"
import { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { createToaster, Toast, ToastAction, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@/components/keyframery/toast"
import { cn } from "@/lib/utils"
import EventCalendarAgenda from "@/components/keyframery/event-calendar/EventCalendarAgenda.vue"
import EventCalendarAgendaGroup from "@/components/keyframery/event-calendar/EventCalendarAgendaGroup.vue"
import EventCalendarAgendaItem from "@/components/keyframery/event-calendar/EventCalendarAgendaItem.vue"
import EventCalendarAgendaList from "@/components/keyframery/event-calendar/EventCalendarAgendaList.vue"
import EventCalendarCard from "./EventCard.vue"
import EventCalendarCreate from "@/components/keyframery/event-calendar/EventCalendarCreate.vue"
import EventCalendarDateTrigger from "@/components/keyframery/event-calendar/EventCalendarDateTrigger.vue"
import EventCalendarDayButton from "@/components/keyframery/event-calendar/EventCalendarDayButton.vue"
import EventCalendarDayStrip from "@/components/keyframery/event-calendar/EventCalendarDayStrip.vue"
import EventCalendarEmpty from "@/components/keyframery/event-calendar/EventCalendarEmpty.vue"
import EventCalendarFiltersTrigger from "@/components/keyframery/event-calendar/EventCalendarFiltersTrigger.vue"
import EventCalendarHeading from "@/components/keyframery/event-calendar/EventCalendarHeading.vue"
import EventCalendarNext from "@/components/keyframery/event-calendar/EventCalendarNext.vue"
import EventCalendarOverlay from "./CalendarOverlay.vue"
import EventCalendarPreview from "@/components/keyframery/event-calendar/EventCalendarPreview.vue"
import EventCalendarPrevious from "@/components/keyframery/event-calendar/EventCalendarPrevious.vue"
import EventCalendarSchedule from "./Schedule.vue"
import EventCalendarStatus from "@/components/keyframery/event-calendar/EventCalendarStatus.vue"
import EventCalendarToday from "@/components/keyframery/event-calendar/EventCalendarToday.vue"
import EventCalendarToolbar from "@/components/keyframery/event-calendar/EventCalendarToolbar.vue"
import EventCalendarViewTrigger from "@/components/keyframery/event-calendar/EventCalendarViewTrigger.vue"
import { elementOf } from "@/components/keyframery/event-calendar/format"
import { border, eventCalendarPress, keyClass, navKey, primary, rule, weekend } from "@/components/keyframery/event-calendar/styles"
import { useCalendarCopy } from "../calendar"

const copy = useCalendarCopy()
const props = defineProps<{ state: EventCalendarState }>()
const model = computed(() => calendarModel(props.state))
const views = computed(() => props.state.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews)
const viewItems = computed(() => views.value.map((view) => ({ value: view, label: copy(view[0].toUpperCase() + view.slice(1)) })))
const dateTrigger = ref<unknown>(null)
const filtersTrigger = ref<unknown>(null)
const frame = ref<HTMLElement | null>(null)
const anchors = { date: () => elementOf(dateTrigger.value), filters: () => elementOf(filtersTrigger.value), frame: () => frame.value }
const hints = computed(() => props.state.keyboardEdit
  ? [["Arrows", props.state.keyboardEdit.mode === "move" ? "move" : "resize"], ["Enter", "apply"], ["Esc", "cancel"]] : [])
function changeView(view: unknown, details: ChangeDetails) {
  if (view) props.state.api.setView(view as View, { reason: "view-select", event: details.event })
}

/* "Event deleted · Undo" for six seconds after each removal; Undo puts it back where it was. */
const toaster = createToaster({ duration: 6000 })
let shown: string | undefined
watch(() => props.state.removal, (removal) => {
  if (!removal) return
  if (shown) toaster.dismiss(shown)
  const count = removal.events.length
  const api = props.state.api
  shown = toaster(count === 1 ? copy("Event deleted") : copy("{count} events deleted", { count }), {
    action: { label: copy("Undo"), onAction: () => { api.undoRemove({ reason: "remove-undo" }) } },
  })
})
onBeforeUnmount(() => toaster.dismiss())
</script>

<template>
  <EventCalendarToolbar class="grid gap-2.5 px-0.5 pb-3">
    <div class="flex flex-wrap items-end justify-between gap-2">
      <div class="min-w-0">
        <div class="flex items-center gap-1">
          <EventCalendarHeading :aria-label="state.date ? model.heading : copy('Schedule')" class="text-xl font-semibold tracking-[-0.02em] @min-[900px]:text-[1.65rem]">
            <span aria-hidden="true" dir="auto">{{ state.date ? model.headingParts.main : copy("Schedule") }}<span v-if="model.headingParts.year" class="ms-[0.3em] text-muted-foreground">{{ model.headingParts.year }}</span></span>
          </EventCalendarHeading>
          <EventCalendarDateTrigger ref="dateTrigger" :aria-label="copy('Go to date')" :class="cn('inline-grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground', eventCalendarPress)">
            <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </EventCalendarDateTrigger>
        </div>
      </div>
      <EventCalendarCreate v-if="model.ready" :class="primary"><span aria-hidden="true" class="text-base leading-3">+</span>{{ copy("New event") }}</EventCalendarCreate>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <div class="inline-flex items-center rounded-[10px] border border-border bg-background shadow-xs">
        <EventCalendarPrevious :aria-label="copy('Previous period')" :class="navKey"><span aria-hidden="true" class="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
        <EventCalendarToday :class="cn(navKey, 'border-x border-border px-3')">{{ copy("Today") }}</EventCalendarToday>
        <EventCalendarNext :aria-label="copy('Next period')" :class="navKey"><span aria-hidden="true" class="text-base rtl:rotate-180">›</span></EventCalendarNext>
      </div>
      <EventCalendarFiltersTrigger v-if="state.options.calendars?.length" ref="filtersTrigger" :class="keyClass">{{ copy("Calendars") }}</EventCalendarFiltersTrigger>
      <EventCalendarViewTrigger class="ms-auto">
        <SegmentedControl :aria-label="copy('Calendar view')" :value="state.view" class="@max-[660px]:hidden" @value-change="changeView">
          <SegmentedControlItem v-for="view in viewItems" :key="view.value" :value="view.value">{{ view.label }}</SegmentedControlItem>
        </SegmentedControl>
        <div data-fd-compact-view="" class="hidden w-32 @max-[660px]:block">
          <Select :value="state.view" :items="viewItems" @value-change="changeView">
            <SelectTrigger :aria-label="copy('Calendar view')" class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="view in viewItems" :key="view.value" :value="view.value"><SelectItemText>{{ view.label }}</SelectItemText><SelectItemIndicator /></SelectItem>
            </SelectContent>
          </Select>
        </div>
      </EventCalendarViewTrigger>
    </div>
  </EventCalendarToolbar>
  <div ref="frame" :class="cn('overflow-hidden rounded-xl border', border)">
    <EventCalendarDayStrip v-if="model.strip.length" :class="cn('flex border-b', border)">
      <EventCalendarDayButton
        v-for="day in model.strip" :key="day.date" :value="day.date" :aria-label="day.label"
        :class="cn('grid min-h-12 min-w-0 flex-1 place-items-center content-center gap-0.5 border-e text-[11px] last:border-e-0 aria-pressed:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_6%,transparent)]', rule, day.weekend && weekend, eventCalendarPress)"
      >
        <span :class="cn('text-[10px] font-medium text-muted-foreground', day.today && 'text-[color:var(--ec-accent)]')">{{ day.weekday }}</span>
        <strong :class="cn('inline-grid size-6 place-items-center rounded-full text-[12.5px] font-semibold tabular-nums', day.today && 'bg-[var(--ec-accent)] text-white')">{{ day.number }}</strong>
      </EventCalendarDayButton>
    </EventCalendarDayStrip>
    <div class="flex min-w-0 @max-[660px]:flex-col">
      <div class="min-w-0 flex-1">
        <EventCalendarStatus v-if="model.invalidZone" class="p-4">{{ copy("Choose a supported IANA time zone.") }}</EventCalendarStatus>
        <EventCalendarStatus v-if="!model.ready && !model.invalidZone" class="p-4 text-muted-foreground">{{ copy("Loading schedule…") }}</EventCalendarStatus>
        <EventCalendarSchedule :state="state" :model="model" />
        <EventCalendarAgenda v-if="model.agenda.length" :class="cn('grid gap-5 p-4', state.view === 'month' && 'border-t', border)" :data-period-motion="state.direction">
          <EventCalendarAgendaGroup
            v-for="{ day, cards } in model.agenda" :key="day.date" :value="day.date" :aria-label="day.label"
            class="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 @max-[420px]:grid-cols-1"
          >
            <h3 class="flex flex-col items-start gap-0.5 pt-1.5 text-[11px] leading-none font-medium text-muted-foreground uppercase tracking-[0.04em]">
              {{ day.weekday }}
              <span :class="cn('inline-grid h-7 min-w-7 place-items-center rounded-full px-1 text-[17px] font-semibold tracking-tight text-[color:var(--event-calendar-ink,var(--foreground))] tabular-nums normal-case',
                day.today && 'bg-[var(--ec-accent)] text-white')">{{ day.number }}</span>
              <span class="sr-only">{{ day.label }}</span>
            </h3>
            <EventCalendarAgendaList v-if="cards.length" :value="day.date" class="grid gap-1.5">
              <EventCalendarAgendaItem v-for="item in cards" :key="item.key" :value="item.key">
                <EventCalendarCard :item="item" :state="state" />
              </EventCalendarAgendaItem>
            </EventCalendarAgendaList>
            <EventCalendarEmpty v-else class="self-center border-b border-dashed border-border py-2.5 text-xs text-muted-foreground">{{ copy("No events scheduled.") }}</EventCalendarEmpty>
          </EventCalendarAgendaGroup>
        </EventCalendarAgenda>
      </div>
    </div>
  </div>
  <EventCalendarStatus v-if="state.options.busy" class="px-2 pt-2 text-xs text-muted-foreground">{{ copy("Loading events…") }}</EventCalendarStatus>
  <EventCalendarStatus v-if="model.invalidCount > 0" class="px-2 pt-2 text-xs text-destructive">{{ copy("{count} invalid event records.", { count: model.invalidCount }) }}</EventCalendarStatus>
  <EventCalendarStatus v-if="state.error && state.overlay?.kind !== 'editor' && state.overlay?.kind !== 'remove'" class="px-2 pt-2 text-xs text-destructive">{{ copy(state.error) }}</EventCalendarStatus>
  <p v-if="state.keyboardEdit" aria-hidden="true" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2 text-[11px] text-muted-foreground">
    <span v-for="[key, label] in hints" :key="key" class="inline-flex items-center gap-1">
      <kbd class="rounded-[4px] border border-border bg-background px-1 font-sans text-[10px] leading-4 text-foreground shadow-xs">{{ copy(key) }}</kbd>{{ copy(label) }}</span>
  </p>
  <EventCalendarPreview class="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed border-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_45%,transparent)] data-[invalid=true]:border-destructive" />
  <EventCalendarOverlay :state="state" :model="model" :anchors="anchors" />
  <ToastRegion :toaster="toaster" side="bottom" align="end" :aria-label="copy('Calendar notifications')">
    <template #default="{ toast }">
      <Toast>
        <div class="flex min-w-0 flex-1 flex-col gap-1 py-0.5"><ToastTitle /><ToastDescription /></div>
        <ToastAction v-if="toast?.action" />
        <ToastClose v-if="toast?.dismissible !== false" :aria-label="copy('Dismiss')" />
      </Toast>
    </template>
  </ToastRegion>
</template>
