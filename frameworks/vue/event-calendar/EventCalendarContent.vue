<script setup lang="ts">
import { computed, type VNodeChild } from "vue"
import { calendarViews, entryLabel, type EventCalendarState, type EventInput, type View } from "@/components/keyframery/core/event-calendar-core"
import { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { cn } from "@/lib/utils"
import EventCalendarAgenda from "./EventCalendarAgenda.vue"
import EventCalendarAgendaGroup from "./EventCalendarAgendaGroup.vue"
import EventCalendarAgendaItem from "./EventCalendarAgendaItem.vue"
import EventCalendarAgendaList from "./EventCalendarAgendaList.vue"
import EventCalendarCard from "./EventCalendarCard.vue"
import EventCalendarCreate from "./EventCalendarCreate.vue"
import EventCalendarDateTrigger from "./EventCalendarDateTrigger.vue"
import EventCalendarDayButton from "./EventCalendarDayButton.vue"
import EventCalendarDayStrip from "./EventCalendarDayStrip.vue"
import EventCalendarEmpty from "./EventCalendarEmpty.vue"
import EventCalendarEventDetails from "./EventCalendarEventDetails.vue"
import EventCalendarFiltersTrigger from "./EventCalendarFiltersTrigger.vue"
import EventCalendarHeading from "./EventCalendarHeading.vue"
import EventCalendarNext from "./EventCalendarNext.vue"
import EventCalendarOverlay from "./EventCalendarOverlay.vue"
import EventCalendarPreview from "./EventCalendarPreview.vue"
import EventCalendarPrevious from "./EventCalendarPrevious.vue"
import EventCalendarSchedule from "./EventCalendarSchedule.vue"
import EventCalendarStatus from "./EventCalendarStatus.vue"
import EventCalendarToday from "./EventCalendarToday.vue"
import EventCalendarToolbar from "./EventCalendarToolbar.vue"
import EventCalendarViewTrigger from "./EventCalendarViewTrigger.vue"
import { border, eventCalendarPress, keyClass, primary } from "./styles"

const props = defineProps<{ state: EventCalendarState; editorFields?: (draft: EventInput) => VNodeChild }>()
const model = computed(() => calendarModel(props.state))
const views = computed(() => props.state.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews)
const panel = computed(() => props.state.options.presentation === "panel" && model.value.overlayEvent)
function changeView(event: Event) {
  const view = (event.target as HTMLSelectElement).value as View
  const result = props.state.api.setView(view, { reason: "view-select", event })
  if (!result.accepted) (event.target as HTMLSelectElement).value = props.state.view
}
</script>

<template>
  <EventCalendarToolbar class="grid gap-2 px-0.5 pb-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="min-w-0">
        <p v-if="state.options.label" class="text-xs font-medium text-muted-foreground">{{ state.options.label }}</p>
        <EventCalendarHeading class="text-xl font-semibold tracking-tight @min-[900px]:text-[1.65rem]">{{ model.heading }}</EventCalendarHeading>
      </div>
      <EventCalendarCreate v-if="model.ready" :class="primary"><span aria-hidden="true" class="text-base leading-3">+</span> New event</EventCalendarCreate>
    </div>
    <div class="flex flex-wrap items-center gap-1.5">
      <EventCalendarPrevious :class="keyClass"><span aria-hidden="true" class="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
      <EventCalendarNext :class="keyClass"><span aria-hidden="true" class="text-base rtl:rotate-180">›</span></EventCalendarNext>
      <EventCalendarToday :class="keyClass">Today</EventCalendarToday>
      <EventCalendarDateTrigger :class="keyClass">Go to date</EventCalendarDateTrigger>
      <EventCalendarFiltersTrigger v-if="state.options.calendars?.length" :class="keyClass">Calendars</EventCalendarFiltersTrigger>
      <span class="min-w-0 px-1 text-[11px] text-muted-foreground">{{ state.timeZone }}</span>
      <EventCalendarViewTrigger class="ms-auto">
        <select aria-label="Calendar view" :value="state.view" :class="cn(keyClass, 'capitalize')" @change="changeView">
          <option v-for="view in views" :key="view" :value="view">{{ view[0].toUpperCase() + view.slice(1) }}</option>
        </select>
      </EventCalendarViewTrigger>
    </div>
  </EventCalendarToolbar>
  <div :class="cn('overflow-hidden rounded-xl border', border)">
    <EventCalendarDayStrip v-if="model.strip.length" :class="cn('flex border-b', border)">
      <EventCalendarDayButton
        v-for="day in model.strip" :key="day.date" :value="day.date" :aria-label="day.label"
        :class="cn('grid min-h-11 min-w-0 flex-1 place-content-center border-e text-[11px] last:border-e-0 aria-pressed:bg-accent', border, eventCalendarPress)"
      >
        <span class="text-muted-foreground">{{ day.weekday }}</span><strong>{{ day.number }}</strong>
      </EventCalendarDayButton>
    </EventCalendarDayStrip>
    <div class="flex min-w-0 @max-[660px]:flex-col">
      <div class="min-w-0 flex-1">
        <EventCalendarStatus v-if="model.invalidZone" class="p-4">Choose a supported IANA time zone.</EventCalendarStatus>
        <EventCalendarStatus v-else-if="!model.ready" class="p-4 text-muted-foreground">Loading schedule…</EventCalendarStatus>
        <EventCalendarSchedule :state="state" :model="model" />
        <EventCalendarAgenda v-if="model.agenda.length" :class="cn('grid gap-4 p-3', state.view === 'month' && 'border-t', border)" :data-period-motion="state.direction">
          <EventCalendarAgendaGroup v-for="{ day, cards } in model.agenda" :key="day.date" :value="day.date" :aria-label="day.label" class="grid gap-2">
            <h3 class="text-[13px] font-semibold">{{ day.label }}</h3>
            <EventCalendarAgendaList v-if="cards.length" :value="day.date" class="grid gap-1.5">
              <EventCalendarAgendaItem v-for="item in cards" :key="item.key" :value="item.key">
                <EventCalendarCard :item="item" :state="state" />
              </EventCalendarAgendaItem>
            </EventCalendarAgendaList>
            <EventCalendarEmpty v-else class="text-xs text-muted-foreground">No events scheduled.</EventCalendarEmpty>
          </EventCalendarAgendaGroup>
        </EventCalendarAgenda>
        <div v-if="state.view === 'year'" class="grid grid-cols-4 gap-4 p-3 @max-[900px]:grid-cols-3 @max-[660px]:grid-cols-2 @max-[420px]:grid-cols-1">
          <section v-for="{ month, label, days, columns } in model.groups" :key="month" :aria-label="label" :class="cn('min-w-0 rounded-lg border p-2', border)">
            <h3 class="mb-2 text-xs font-semibold">{{ label }}</h3>
            <div class="grid gap-0.5" :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }">
              <template v-for="{ day, count } in days" :key="day.date">
                <span v-if="day.date.slice(0, 7) !== month.slice(0, 7)" aria-hidden="true" />
                <EventCalendarDayButton
                  v-else :value="day.date" :aria-label="`${day.label}, ${count} ${count === 1 ? 'event' : 'events'}`"
                  :class="cn('grid h-7 place-items-center rounded text-[11px] tabular-nums hover:bg-accent aria-current:bg-accent', eventCalendarPress,
                    count > 0 && 'font-bold decoration-[var(--event-calendar-accent,var(--primary))] underline underline-offset-2')"
                >{{ day.number }}</EventCalendarDayButton>
              </template>
            </div>
          </section>
        </div>
      </div>
      <aside
        v-if="panel" :aria-label="panel.title"
        :class="cn('w-60 shrink-0 border-s bg-muted/30 p-4 @max-[660px]:w-full @max-[660px]:border-s-0 @max-[660px]:border-t', border)"
      >
        <div class="mb-2 flex items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">{{ panel.title }}</h3>
          <button type="button" :class="keyClass" aria-label="Close event details" @click="state.api.setOverlay(null)">×</button>
        </div>
        <EventCalendarEventDetails :state="state" :model="model" />
      </aside>
    </div>
  </div>
  <EventCalendarStatus v-if="state.options.busy" class="px-2 pt-2 text-xs text-muted-foreground">Loading events…</EventCalendarStatus>
  <EventCalendarStatus v-if="model.invalidCount > 0" class="px-2 pt-2 text-xs text-destructive">{{ model.invalidCount }} invalid event records.</EventCalendarStatus>
  <EventCalendarStatus v-if="state.error && state.overlay?.kind !== 'editor' && state.overlay?.kind !== 'remove'" class="px-2 pt-2 text-xs text-destructive">{{ state.error }}</EventCalendarStatus>
  <EventCalendarStatus v-if="state.keyboardEdit" class="px-2 pt-2 text-xs">{{ entryLabel(state.keyboardEdit.candidate, state.timeZone, model.locale) }}. Enter to apply or Escape to cancel.</EventCalendarStatus>
  <EventCalendarPreview class="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-sm border-2 border-ring bg-accent/50 data-[invalid=true]:border-destructive" />
  <EventCalendarOverlay :state="state" :model="model" :editor-fields="editorFields">
    <template v-if="$slots['editor-fields']" #editor-fields="{ draft }">
      <slot name="editor-fields" :draft="draft" />
    </template>
  </EventCalendarOverlay>
</template>
