<script setup lang="ts">
import { computed } from "vue"
import type { EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { CalendarCell } from "@/components/keyframery/core/event-calendar-model-core"
import { cn } from "@/lib/utils"
import EventCalendarCard from "./EventCalendarCard.vue"
import EventCalendarCell from "./EventCalendarCell.vue"
import EventCalendarDateButton from "./EventCalendarDateButton.vue"
import EventCalendarMore from "./EventCalendarMore.vue"
import EventCalendarNow from "./EventCalendarNow.vue"
import { border, eventCalendarPress, muted } from "./styles"

const props = defineProps<{ item: CalendarCell; state: EventCalendarState; month: boolean; hour?: boolean }>()
const cell = computed(() => {
  const { value, row, col, date, instant, unavailable } = props.item
  return { value, row, col, date, instant, unavailable }
})
</script>

<template>
  <EventCalendarCell
    v-bind="cell" :aria-label="item.label + (item.background ? ' · ' + item.background : '')"
    :data-events="item.ids.length ? JSON.stringify(item.ids) : undefined" :data-background="item.background"
    :class="cn('relative min-w-0 border-s outline-none hover:bg-accent/25 focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
      border, hour && 'border-t', (item.outside || item.offHours || cell.unavailable || item.background) && muted,
      'aria-selected:bg-accent aria-disabled:cursor-not-allowed')"
  >
    <EventCalendarDateButton v-if="month" :value="cell.date" :aria-label="item.label" :class="cn(
      'm-1 inline-grid size-6 place-items-center rounded-full text-[11px] font-medium hover:bg-accent aria-current:border aria-current:border-border',
      cell.date === state.date && 'bg-primary text-primary-foreground hover:bg-primary', item.outside && 'opacity-55', eventCalendarPress
    )">{{ item.text }}</EventCalendarDateButton>
    <EventCalendarCard v-for="card in item.cards" :key="card.key" :item="card" :cell="cell" :state="state" />
    <EventCalendarMore
      v-if="item.more.length > 0" :value="cell.value + '/more'" :date="cell.date" :ids="item.more"
      :class="cn(
        'absolute z-20 rounded border border-border bg-background px-1 text-[10px] leading-4 shadow-xs hover:bg-accent',
        month ? 'inset-s-1 bottom-1' : 'inset-e-1 bottom-0',
        month && '@max-[660px]:leading-3', eventCalendarPress
      )"
    >+{{ item.more.length }}<span class="max-sm:sr-only"> more</span></EventCalendarMore>
    <EventCalendarNow
      v-if="item.now !== undefined" :value="cell.value + '/now'" :position="item.now"
      class="pointer-events-none absolute inset-x-0 top-[calc(var(--event-calendar-now-position)*var(--ec-step))] z-10 h-px bg-[var(--event-calendar-accent,var(--primary))] before:absolute before:inset-s-0 before:-top-0.5 before:size-[5px] before:rounded-full before:bg-[var(--event-calendar-accent,var(--primary))]"
    >
      <span class="absolute inset-s-2 -top-2 whitespace-nowrap bg-background px-0.5 text-[10px] font-medium tabular-nums text-[color:var(--event-calendar-accent,var(--primary))]">{{ item.nowLabel }}</span>
    </EventCalendarNow>
  </EventCalendarCell>
</template>
