<script setup lang="ts">
import { computed, type CSSProperties } from "vue"
import type { EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { CalendarCell, Ghost } from "@/components/keyframery/core/event-calendar-model-core"
import { cn } from "@/lib/utils"
import EventCalendarCard from "./EventCard.vue"
import EventCalendarCell from "@/components/keyframery/event-calendar/EventCalendarCell.vue"
import EventCalendarDateButton from "@/components/keyframery/event-calendar/EventCalendarDateButton.vue"
import EventCalendarMore from "@/components/keyframery/event-calendar/EventCalendarMore.vue"
import EventCalendarNow from "@/components/keyframery/event-calendar/EventCalendarNow.vue"
import EventCalendarReadout from "./EventReadout.vue"
import { eventCalendarPress, hatch, muted, offHours, rule, weekend } from "@/components/keyframery/event-calendar/styles"
import { useCalendarCopy } from "../calendar"

const copy = useCalendarCopy()
const props = defineProps<{
  item: CalendarCell; state: EventCalendarState; month: boolean; hour?: boolean
  ghost: Ghost | null; anchor: boolean; weekendDay?: boolean; bandStart?: boolean
}>()
const cell = computed(() => {
  const { value, row, col, date, instant, unavailable } = props.item
  return { value, row, col, date, instant, unavailable }
})
const more = computed(() => props.month && props.item.more.length
  ? props.state.options.monthOverflow?.format(props.item.more.length, props.item.date) : undefined)
const color = computed(() => props.ghost ? props.state.options.categories?.find((choice) => choice.id === props.ghost?.after.categoryId)?.color : undefined)
const localizedLabel = computed(() => props.item.label
  .replace(/ · (All day|Unavailable)$/, (_, label: string) => " · " + copy(label)))
const tone = computed(() => {
  const { item } = props
  return (item.unavailable || item.background) ? cn(offHours, hatch) : item.outside ? muted : props.weekendDay ? weekend : item.offHours && offHours
})
const style = computed<CSSProperties>(() => ({
  "--ec-ghost": props.item.ghostCover || props.item.ghost ? color.value ?? "var(--event-calendar-ink,var(--foreground))" : undefined,
}))
/* At the edge that moves: above for a move or a new start, below for a new end and for keyboard moves,
   so the event being moved stays readable. */
const readoutPlace = computed(() => props.ghost && (props.ghost.keyboard || props.ghost.mode === "end" || props.ghost.mode === "create")
  ? "inset-s-0 top-[calc(100%+5px)]" : "inset-s-0 bottom-[calc(100%+5px)]")
</script>

<template>
  <EventCalendarCell
    v-bind="cell" :aria-label="localizedLabel + (item.background ? ' · ' + item.background : '')"
    :data-events="item.ids.length ? JSON.stringify(item.ids) : undefined"
    :data-background="item.background" :title="item.background"
    :data-ghost="item.ghostCover ? '' : undefined"
    :class="cn(
      'relative min-w-0 border-s outline-none hover:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_3%,transparent)] focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
      rule, hour && 'border-t', tone,
      'aria-selected:bg-accent aria-disabled:cursor-not-allowed',
      /* A month or all-day landing: the covered days take a dashed outline. */
      'data-ghost:bg-[color-mix(in_oklab,var(--ec-ghost)_10%,transparent)] data-ghost:outline-dashed data-ghost:outline-[1.5px] data-ghost:-outline-offset-[3px] data-ghost:outline-[color-mix(in_oklab,var(--ec-ghost)_70%,transparent)]',
      ghost?.message && 'data-ghost:outline-destructive',
    )"
    :style="style"
  >
    <EventCalendarDateButton v-if="month" :value="cell.date" :aria-label="localizedLabel" :class="cn(
      'm-1 inline-grid size-6 place-items-center rounded-full text-[11.5px] font-medium tabular-nums hover:bg-accent',
      cell.date === state.date && !item.today && 'bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_9%,transparent)] font-semibold',
      item.today && 'bg-[var(--ec-accent)] font-semibold text-white hover:bg-[var(--ec-accent)]',
      item.outside && !item.today && 'opacity-50', eventCalendarPress,
    )">{{ item.text }}</EventCalendarDateButton>
    <!-- A background range names itself once, at its top. -->
    <span v-if="bandStart && item.background" aria-hidden="true" class="pointer-events-none absolute inset-x-1.5 top-0.5 truncate text-[10px] leading-3 font-medium text-muted-foreground">{{ item.background }}</span>
    <EventCalendarCard v-for="card in item.cards" :key="card.key" :item="card" :cell="cell" :state="state" />
    <EventCalendarMore
      v-if="item.more.length > 0" :value="cell.value + '/more'" :date="cell.date" :ids="item.more"
      :aria-label="more?.label ?? copy('Show {count} more events on {date}', { count: item.more.length, date: cell.date })"
      :class="cn(
        'absolute z-20 rounded-[5px] px-1 text-[10.5px] leading-4 font-medium text-muted-foreground hover:bg-accent hover:text-foreground',
        month ? 'inset-s-1 bottom-1' : 'inset-e-1 bottom-0 border border-border bg-background shadow-xs',
        month && '@max-[660px]:leading-3', eventCalendarPress,
      )"
    ><bdi v-if="more" dir="ltr">{{ more.count }}</bdi><bdi v-else dir="ltr">+{{ copy("{count}", { count: item.more.length }) }}</bdi><span class="max-sm:sr-only">{{ " " + (more?.more ?? copy("more")) }}</span></EventCalendarMore>
    <span
      v-if="item.ghost" aria-hidden="true" data-slot="event-calendar-ghost" :data-invalid="ghost?.message ? 'true' : 'false'"
      :class="cn(
        'pointer-events-none absolute inset-s-[2px] z-[15] w-[calc(100%-8px)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed',
        'border-[color-mix(in_oklab,var(--ec-ghost)_75%,transparent)] bg-[color-mix(in_oklab,var(--ec-ghost)_9%,transparent)]',
        'data-[invalid=true]:border-destructive data-[invalid=true]:bg-[color-mix(in_oklab,var(--destructive)_8%,transparent)]',
      )"
      :style="{ top: `calc(${item.ghost.top} * var(--ec-step))`, height: `calc(${item.ghost.height} * var(--ec-step) - 2px)` }"
    >
      <EventCalendarReadout v-if="item.ghost.first && ghost" :ghost="ghost" :class="readoutPlace" />
    </span>
    <EventCalendarReadout v-if="anchor && ghost && !item.ghost" :ghost="ghost" class="inset-e-1 top-1" />
    <EventCalendarNow
      v-if="item.now !== undefined" :value="cell.value + '/now'" :position="item.now"
      :class="cn(
        'pointer-events-none absolute inset-s-0 inset-e-0 top-[calc(var(--event-calendar-now-position)*var(--ec-step))] z-[12] h-[1.5px] -translate-y-1/2 bg-[var(--ec-accent)]',
        /* The keyframe diamond: the playhead on the day's timeline. */
        'before:absolute before:-start-[4.5px] before:top-1/2 before:size-2 before:-translate-y-1/2 before:rotate-45 before:rounded-[1.5px] before:bg-[var(--ec-accent)]',
      )"
    >
      <span class="sr-only">{{ item.nowLabel }}</span>
    </EventCalendarNow>
  </EventCalendarCell>
</template>
