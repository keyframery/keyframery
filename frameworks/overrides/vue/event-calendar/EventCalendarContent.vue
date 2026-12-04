<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type VNodeChild } from "vue"
import type { ChangeDetails } from "@ui-sdk/core"
import { calendarViews, type EventCalendarState, type EventInput, type View } from "@/components/keyframery/core/event-calendar-core"
import { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { createToaster, ToastRegion } from "@/components/keyframery/toast"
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
import { elementOf } from "./format"
import { border, eventCalendarPress, keyClass, navKey, primary, rule, weekend } from "./styles"

const props = defineProps<{ state: EventCalendarState; editorFields?: (draft: EventInput) => VNodeChild }>()
const model = computed(() => calendarModel(props.state))
const views = computed(() => props.state.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews)
const viewItems = computed(() => views.value.map((view) => ({ value: view, label: view[0].toUpperCase() + view.slice(1) })))
const panel = computed(() => props.state.options.presentation === "panel" && model.value.overlayEvent)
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
  shown = toaster(count === 1 ? "Event deleted" : `${count} events deleted`, {
    action: { label: "Undo", onAction: () => { api.undoRemove({ reason: "remove-undo" }) } },
  })
})
onBeforeUnmount(() => toaster.dismiss())
</script>

<template>
  <EventCalendarToolbar class="grid gap-2.5 px-0.5 pb-3">
    <div class="flex flex-wrap items-end justify-between gap-2">
      <div class="min-w-0">
        <p v-if="state.options.label" class="text-xs font-medium text-muted-foreground">{{ state.options.label }}</p>
        <div class="flex items-center gap-1">
          <EventCalendarHeading :aria-label="model.heading" class="text-xl font-semibold tracking-[-0.02em] @min-[900px]:text-[1.65rem]">
            <span aria-hidden="true" dir="auto">{{ model.headingParts.main }}<span v-if="model.headingParts.year" class="ms-[0.3em] text-muted-foreground">{{ model.headingParts.year }}</span></span>
          </EventCalendarHeading>
          <EventCalendarDateTrigger ref="dateTrigger" :class="cn('inline-grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground', eventCalendarPress)">
            <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </EventCalendarDateTrigger>
        </div>
      </div>
      <EventCalendarCreate v-if="model.ready" :class="primary"><span aria-hidden="true" class="text-base leading-3">+</span> New event</EventCalendarCreate>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <div class="inline-flex items-center rounded-[10px] border border-border bg-background shadow-xs">
        <EventCalendarPrevious :class="navKey"><span aria-hidden="true" class="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
        <EventCalendarToday :class="cn(navKey, 'border-x border-border px-3')">Today</EventCalendarToday>
        <EventCalendarNext :class="navKey"><span aria-hidden="true" class="text-base rtl:rotate-180">›</span></EventCalendarNext>
      </div>
      <EventCalendarFiltersTrigger v-if="state.options.calendars?.length" ref="filtersTrigger" :class="keyClass">Calendars</EventCalendarFiltersTrigger>
      <EventCalendarViewTrigger class="ms-auto">
        <SegmentedControl aria-label="Calendar view" :value="state.view" class="@max-[660px]:hidden" @value-change="changeView">
          <SegmentedControlItem v-for="view in viewItems" :key="view.value" :value="view.value">{{ view.label }}</SegmentedControlItem>
        </SegmentedControl>
        <div class="hidden w-32 @max-[660px]:block">
          <Select :value="state.view" :items="viewItems" @value-change="changeView">
            <SelectTrigger aria-label="Calendar view" class="w-full"><SelectValue /></SelectTrigger>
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
        <EventCalendarStatus v-if="model.invalidZone" class="p-4">Choose a supported IANA time zone.</EventCalendarStatus>
        <EventCalendarStatus v-if="!model.ready && !model.invalidZone" class="p-4 text-muted-foreground">Loading schedule…</EventCalendarStatus>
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
            <EventCalendarEmpty v-else class="self-center border-b border-dashed border-border py-2.5 text-xs text-muted-foreground">No events scheduled.</EventCalendarEmpty>
          </EventCalendarAgendaGroup>
        </EventCalendarAgenda>
        <!-- Twelve small months: weekday initials, the days, today's red disc and a dot per event. -->
        <div v-if="state.view === 'year'" class="grid grid-cols-4 gap-x-6 gap-y-5 p-4 @max-[900px]:grid-cols-3 @max-[660px]:grid-cols-2 @max-[420px]:grid-cols-1">
          <section v-for="{ month, label, days, columns } in model.groups" :key="month" :aria-label="label" class="min-w-0">
            <h3 :class="cn('mb-1.5 px-1 text-[13px] font-semibold tracking-tight', month.slice(0, 7) === model.todayDate.slice(0, 7) && 'text-[color:var(--ec-accent)]')">{{ label }}</h3>
            <div class="grid" :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }">
              <abbr
                v-for="weekday in model.weekdays.slice(0, columns)" :key="weekday.date" :title="weekday.label"
                class="grid h-5 place-items-center text-[9.5px] font-medium text-muted-foreground no-underline"
              >{{ weekday.narrow }}</abbr>
              <template v-for="{ day, count, dots } in days" :key="day.date">
                <span v-if="day.date.slice(0, 7) !== month.slice(0, 7)" aria-hidden="true" />
                <EventCalendarDayButton
                  v-else :value="day.date" :aria-label="`${day.label}, ${count} ${count === 1 ? 'event' : 'events'}`"
                  :class="cn('group/day relative grid h-8 place-items-center rounded-md text-[11.5px] tabular-nums hover:bg-accent', eventCalendarPress,
                    day.weekend && 'text-muted-foreground', count > 0 && 'font-semibold text-[color:var(--event-calendar-ink,var(--foreground))]')"
                >
                  <span :class="cn('-mt-1.5 grid size-[1.375rem] place-items-center rounded-full', day.today && 'bg-[var(--ec-accent)] text-white')">{{ day.number }}</span>
                  <span v-if="dots.length > 0" aria-hidden="true" class="absolute bottom-1 flex gap-[2px]">
                    <span v-for="(color, index) in dots" :key="index" class="size-[3px] rounded-full bg-[var(--ec-dot)]" :style="{ '--ec-dot': color || 'var(--muted-foreground)' }" />
                  </span>
                </EventCalendarDayButton>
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
  <p v-if="state.keyboardEdit" aria-hidden="true" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2 text-[11px] text-muted-foreground">
    <span v-for="[key, label] in hints" :key="key" class="inline-flex items-center gap-1">
      <kbd class="rounded-[4px] border border-border bg-background px-1 font-sans text-[10px] leading-4 text-foreground shadow-xs">{{ key }}</kbd>{{ label }}</span>
  </p>
  <EventCalendarPreview class="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed border-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_45%,transparent)] data-[invalid=true]:border-destructive" />
  <EventCalendarOverlay :state="state" :model="model" :editor-fields="editorFields" :anchors="anchors">
    <template v-if="$slots['editor-fields']" #editor-fields="{ draft }">
      <slot name="editor-fields" :draft="draft" />
    </template>
  </EventCalendarOverlay>
  <ToastRegion :toaster="toaster" side="bottom" align="end" aria-label="Calendar notifications" />
</template>
