<script setup lang="ts">
import { computed, onMounted, ref, watch, type ComponentPublicInstance, type CSSProperties } from "vue"
import type { EventCalendarState, View } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { cn } from "@/lib/utils"
import EventCalendarColumnHeader from "./EventCalendarColumnHeader.vue"
import EventCalendarGrid from "./EventCalendarGrid.vue"
import EventCalendarGridCell from "./EventCalendarGridCell.vue"
import EventCalendarRow from "./EventCalendarRow.vue"
import EventCalendarTimeRail from "./EventCalendarTimeRail.vue"
import EventCalendarViewport from "./EventCalendarViewport.vue"
import { border, muted, rowClass, surface } from "./styles"

const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel> }>()
const month = computed(() => props.state.view === "month")
const viewport = ref<ComponentPublicInstance>()
const remembered: Partial<Record<View, number>> = {}
const style = computed<CSSProperties>(() => ({
  "--ec-columns": `${props.model.timed ? "3.4rem " : props.state.options.showWeekNumbers ? "1.65rem " : ""}repeat(${props.model.columns}, minmax(0, 1fr))`,
  "--ec-step": `calc(var(--event-calendar-hour-height,${props.state.options.density === "compact" ? 48 : 60}px) * ${props.model.snapMinutes / 60})`,
  "--ec-band-top": month.value ? "2rem" : "0.25rem",
  "--ec-all-day-height": `${Math.max(34, 8 + props.model.laneCount * 22)}px`,
}))
function restoreScroll() {
  const element = viewport.value?.$el
  if (!(element instanceof HTMLElement) || !props.model.timed) return
  const initial = element.querySelector<HTMLElement>("[data-initial-time]")
  const header = element.querySelector<HTMLElement>("[data-grid-header]")
  const shelf = element.querySelector<HTMLElement>("[data-all-day-row]")
  if (initial) {
    const top = initial.offsetTop - (header?.offsetHeight ?? 0) - (shelf?.offsetHeight ?? 0)
    element.scrollTop = remembered[props.state.view] ?? top
  }
}
function rememberScroll(event: Event) {
  if (props.model.timed && event.currentTarget instanceof HTMLElement) remembered[props.state.view] = event.currentTarget.scrollTop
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
        <EventCalendarTimeRail v-if="model.timed" class="grid place-items-center text-[10px] text-muted-foreground">Time</EventCalendarTimeRail>
        <span v-if="month && state.options.showWeekNumbers" aria-hidden="true" />
        <EventCalendarColumnHeader
          v-for="day in model.headers" :key="day.date" :value="day.date" :aria-label="model.timed ? day.label : day.weekday"
          :class="cn('flex min-w-0 items-center gap-2 border-s px-2 text-[11px] text-muted-foreground', border, model.timed ? 'h-10' : 'h-8',
            model.timed && day.date === state.date && muted)"
        >{{ day.weekday }}<strong v-if="model.timed" class="text-sm font-semibold text-foreground">{{ day.number }}</strong></EventCalendarColumnHeader>
      </EventCalendarRow>
      <EventCalendarRow v-if="model.timed" value="all-day" data-all-day-row="true" :class="cn(rowClass, 'sticky top-10 z-20 h-[var(--ec-all-day-height)] border-b', surface, border)">
        <EventCalendarTimeRail class="self-center px-2 text-[10px] text-muted-foreground">All day</EventCalendarTimeRail>
        <EventCalendarGridCell v-for="item in model.rows[0].cells" :key="item.value" :item="item" :state="state" :month="false" />
      </EventCalendarRow>
      <div :key="state.sequence" role="presentation" :data-period-motion="state.direction">
        <EventCalendarRow
          v-for="(row, index) in model.rows.slice(model.timed ? 1 : 0)" :key="row.key" :value="row.key"
          :data-initial-time="model.timed && index === model.scrollRow ? '' : undefined"
          :class="cn(rowClass, month ? 'min-h-[5.8rem] border-b last:border-b-0 @max-[660px]:min-h-14' : 'h-[var(--ec-step)]', border)"
        >
          <EventCalendarTimeRail v-if="model.timed" class="relative min-w-0 tabular-nums text-muted-foreground">
            <span v-if="row.label" class="absolute inset-e-2 top-1 whitespace-nowrap text-[10px]">{{ row.label }}</span>
          </EventCalendarTimeRail>
          <span v-if="month && row.weekNumber !== undefined" aria-hidden="true" class="p-1 text-[10px] text-muted-foreground">{{ row.weekNumber }}</span>
          <EventCalendarGridCell v-for="item in row.cells" :key="item.value" :item="item" :state="state" :month="month" :hour="row.hour" />
        </EventCalendarRow>
      </div>
    </EventCalendarGrid>
  </EventCalendarViewport>
</template>
