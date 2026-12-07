<script setup lang="ts">
import { computed, onMounted, ref, watch, type ComponentPublicInstance, type CSSProperties } from "vue"
import type { EventCalendarState, View } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { cn } from "@/lib/utils"
import EventCalendarColumnHeader from "@/components/keyframery/event-calendar/EventCalendarColumnHeader.vue"
import EventCalendarGrid from "@/components/keyframery/event-calendar/EventCalendarGrid.vue"
import EventCalendarGridCell from "./ScheduleCell.vue"
import EventCalendarRow from "@/components/keyframery/event-calendar/EventCalendarRow.vue"
import EventCalendarTimeRail from "@/components/keyframery/event-calendar/EventCalendarTimeRail.vue"
import EventCalendarViewport from "@/components/keyframery/event-calendar/EventCalendarViewport.vue"
import { border, rowClass, rule, surface, weekend } from "@/components/keyframery/event-calendar/styles"
import { useCalendarCopy } from "../calendar"

const copy = useCalendarCopy()
const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel> }>()
const month = computed(() => props.state.view === "month")
const viewport = ref<ComponentPublicInstance>()
const remembered: Partial<Record<View, number>> = {}
const style = computed<CSSProperties>(() => ({
  "--ec-columns": `${props.model.timed ? "3rem " : props.state.options.showWeekNumbers ? "1.65rem " : ""}repeat(${props.model.columns}, minmax(0, 1fr))`,
  "--ec-step": `calc(var(--event-calendar-hour-height,${props.state.options.density === "compact" ? 48 : 60}px) * ${props.model.snapMinutes / 60})`,
  "--ec-band-top": month.value ? "2rem" : "0.25rem",
  /* Room for every visible lane and the "+N more" under it. */
  "--ec-month-lanes": Math.max(2, props.state.options.monthEventLimit ?? props.state.options.eventLimit ?? 3),
  "--ec-all-day-height": `${Math.max(34, 8 + props.model.laneCount * 22)}px`,
}))
const body = computed(() => props.model.rows.slice(props.model.timed ? 1 : 0))
function restoreScroll() {
  const element = viewport.value?.$el
  if (!(element instanceof HTMLElement) || !props.model.timed) return
  const initial = element.querySelector<HTMLElement>("[data-initial-time]")
  const header = element.querySelector<HTMLElement>("[data-grid-header]")
  const shelf = element.querySelector<HTMLElement>("[data-all-day-row]")
  if (initial) {
    // A few pixels of the hour above, so the first hour's label isn't cut by the header.
    const top = initial.offsetTop - (header?.offsetHeight ?? 0) - (shelf?.offsetHeight ?? 0) - 10
    element.scrollTop = remembered[props.state.view] ?? top
  }
}
function rememberScroll(event: Event) {
  if (props.model.timed && event.currentTarget instanceof HTMLElement) remembered[props.state.view] = event.currentTarget.scrollTop
}
/* The time now, on its row: the faint line across every other day and the pill on the rail. */
function nowOf(row: (typeof body.value)[number]) {
  return props.model.timed ? row.cells.find((item) => item.now !== undefined) : undefined
}
function bandStart(index: number, item: (typeof body.value)[number]["cells"][number]) {
  return Boolean(item.background) && props.model.rows[(props.model.timed ? 1 : 0) + index - 1]?.cells[item.col]?.background !== item.background
}
onMounted(restoreScroll)
watch(() => [props.state.view, props.model.timed, props.model.scrollRow], restoreScroll, { flush: "post" })
</script>

<template>
  <EventCalendarViewport
    v-if="model.rows.length" ref="viewport"
    :class="cn('relative min-w-0 flex-1 overflow-auto overscroll-contain', model.timed && 'max-h-[42rem] @max-[660px]:max-h-[29rem]')"
    @scroll="rememberScroll"
  >
    <EventCalendarGrid :value="state.view" :rows="model.rows.length" :cols="model.columns" :aria-label="model.heading" class="min-w-0" :style="style">
      <EventCalendarRow value="headers" data-grid-header="true" :class="cn(rowClass, 'sticky top-0 z-30 border-b', surface, border)">
        <EventCalendarTimeRail v-if="model.timed" class="flex items-end justify-end px-1.5 pb-1.5 text-[10px] font-medium text-muted-foreground" :title="state.timeZone">
          <span :aria-label="copy('Time zone {zone}', { zone: state.timeZone })">{{ model.zoneLabel }}</span>
        </EventCalendarTimeRail>
        <span v-if="month && state.options.showWeekNumbers" aria-hidden="true" />
        <EventCalendarColumnHeader
          v-for="day in model.headers" :key="day.date" :value="day.date" :aria-label="model.timed ? day.label : day.weekday"
          :class="cn('flex min-w-0 items-center gap-1.5 border-s px-2 text-[11px] font-medium text-muted-foreground', rule, model.timed ? 'h-11' : 'h-8 text-[10.5px] tracking-[0.04em] uppercase',
            day.weekend && weekend, day.today && 'text-[color:var(--ec-accent)]')"
        >{{ day.weekday }}<strong v-if="model.timed" :class="cn(
          'inline-grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-semibold tabular-nums text-[color:var(--event-calendar-ink,var(--foreground))]',
          day.today && 'bg-[var(--ec-accent)] text-white',
          !day.today && day.date === state.date && 'bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_8%,transparent)]',
        )">{{ day.number }}</strong></EventCalendarColumnHeader>
      </EventCalendarRow>
      <EventCalendarRow v-if="model.timed" value="all-day" data-all-day-row="true" :class="cn(rowClass, 'sticky top-11 z-20 h-[var(--ec-all-day-height)] border-b', surface, border)">
        <EventCalendarTimeRail class="self-center pe-1.5 text-end text-[10px] leading-tight text-muted-foreground">{{ copy("All day") }}</EventCalendarTimeRail>
        <!-- Keyed by coordinate too: a day that moves to another column (compact Week) binds again. -->
        <EventCalendarGridCell
          v-for="item in model.rows[0].cells" :key="`${item.value}@${item.row}:${item.col}`" :item="item" :state="state" :month="false"
          :ghost="model.ghost" :anchor="model.ghostAnchor === item.value" :weekend-day="model.headers[item.col]?.weekend"
        />
      </EventCalendarRow>
      <div :key="state.sequence" role="presentation" :data-period-motion="state.direction">
        <EventCalendarRow
          v-for="(row, index) in body" :key="row.key" :value="row.key"
          :data-initial-time="model.timed && index === model.scrollRow ? '' : undefined"
          :class="cn(rowClass, 'relative', month ? 'min-h-[calc(3.3rem+var(--ec-month-lanes)*1.34rem)] border-b last:border-b-0 @max-[660px]:min-h-14' : 'h-[var(--ec-step)]', month ? rule : border)"
        >
          <!-- The time now, faint across every other day. -->
          <span
            v-if="nowOf(row)" aria-hidden="true" class="pointer-events-none absolute inset-e-0 inset-s-[3rem] z-[11] h-px -translate-y-1/2 bg-[color-mix(in_oklab,var(--ec-accent)_38%,transparent)]"
            :style="{ top: `calc(${nowOf(row)?.now} * var(--ec-step))` }"
          />
          <EventCalendarTimeRail v-if="model.timed" class="relative min-w-0 tabular-nums text-muted-foreground">
            <!-- "9 AM", centred on its rule; the first hour sits under the header, so it has none. -->
            <span v-if="row.hourText && index > 0" dir="auto" class="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10.5px] leading-none font-medium">
              {{ row.hourText.hour }}<span v-if="row.hourText.period" class="ms-0.5 text-[9px] tracking-[0.02em]">{{ row.hourText.period }}</span>
            </span>
            <span v-else-if="row.label && !row.hourText" class="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10px] leading-none">{{ row.label }}</span>
            <span
              v-if="nowOf(row)" aria-hidden="true" dir="auto" class="absolute inset-e-0.5 z-20 -translate-y-1/2 rounded-full bg-[var(--ec-accent)] px-1 text-[9.5px] whitespace-nowrap leading-4 font-semibold text-white tabular-nums"
              :style="{ top: `calc(${nowOf(row)?.now} * var(--ec-step))` }"
            >{{ nowOf(row)?.nowLabel }}</span>
          </EventCalendarTimeRail>
          <span v-if="month && row.weekNumber !== undefined" aria-hidden="true" class="p-1 text-[10px] text-muted-foreground">{{ row.weekNumber }}</span>
          <EventCalendarGridCell
            v-for="item in row.cells" :key="`${item.value}@${item.row}:${item.col}`" :item="item" :state="state" :month="month" :hour="row.hour"
            :band-start="bandStart(index, item)"
            :ghost="model.ghost" :anchor="model.ghostAnchor === item.value" :weekend-day="model.headers[item.col]?.weekend"
          />
        </EventCalendarRow>
      </div>
    </EventCalendarGrid>
  </EventCalendarViewport>
</template>
