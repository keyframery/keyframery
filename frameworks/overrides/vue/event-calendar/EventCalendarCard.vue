<script setup lang="ts">
import { computed, type CSSProperties } from "vue"
import type { EventCalendarState, ScheduleCell } from "@/components/keyframery/core/event-calendar-core"
import type { CalendarCard } from "@/components/keyframery/core/event-calendar-model-core"
import { cn } from "@/lib/utils"
import EventCalendarEvent from "./EventCalendarEvent.vue"
import EventCalendarResizeStart from "./EventCalendarResizeStart.vue"
import EventCalendarResizeEnd from "./EventCalendarResizeEnd.vue"
import { cardClass } from "./styles"

const props = defineProps<{ item: CalendarCard; cell?: ScheduleCell; state: EventCalendarState }>()
const timed = computed(() => props.item.top !== undefined)
const span = computed(() => props.item.span !== undefined)
const agenda = computed(() => !props.cell)
const style = computed<CSSProperties>(() => {
  const { item } = props
  return {
    "--ec-color": item.color,
    "--ec-fill": item.color ? "color-mix(in oklab,var(--event-calendar-surface,var(--background)),var(--ec-color) 18%)" : undefined,
    "--ec-card-top": item.top === undefined ? undefined : `calc(${item.top} * var(--ec-step))`,
    "--ec-card-height": item.height === undefined ? undefined : `calc(${item.height} * var(--ec-step) - 2px)`,
    "--ec-card-start": item.offset === undefined ? "3px" : `calc(${item.offset}% + 3px)`,
    "--ec-card-width": item.width === undefined ? `calc(${item.span ?? 1} * 100% - 6px)` : `calc(${item.width}% - 6px)`,
    "--ec-card-lane": item.lane ?? 0,
  }
})
const positioned = computed(() => timed.value
  ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[var(--ec-card-top)] h-[var(--ec-card-height)] w-[var(--ec-card-width)] flex flex-col items-start justify-start px-1.5 py-1"
  : span.value
    ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-[var(--ec-card-width)] px-1.5"
    : "w-full px-2.5 py-2.5")
const grip = "absolute z-20 touch-none rounded-full bg-current/35 opacity-0 hover:opacity-100 group-hover:opacity-40"
const editable = computed(() => props.state.options.editable !== false && props.state.options.canEditEvent?.("resize", props.item.event) !== false)
const category = computed(() => props.state.options.categories?.find((choice) => choice.id === props.item.event.categoryId)?.label)
</script>

<template>
  <EventCalendarEvent
    :value="item.key" :event-id="item.event.id" :cell="cell" :aria-label="item.name"
    :data-agent-hidden="state.options.agentEventLabel?.(item.event) === null ? '' : undefined"
    :class="cn(cardClass, positioned, 'group', item.continuesBefore && 'rounded-s-none border-s-transparent', item.continuesAfter && 'rounded-e-none',
      span && state.view === 'month' && '@max-[660px]:top-[calc(1.85rem+var(--ec-card-lane)*0.36rem)] @max-[660px]:h-1 @max-[660px]:p-0 @max-[660px]:bg-[var(--ec-color,var(--primary))]')"
    :style="style"
  >
    <span :class="cn('max-w-full text-[11px] leading-[1.25] font-semibold', timed ? 'line-clamp-2' : 'block truncate', agenda && 'text-[13px]', span && state.view === 'month' && '@max-[660px]:sr-only')">{{ item.event.title }}</span>
    <span v-if="timed || agenda" class="block truncate text-[10px] leading-[1.3] text-muted-foreground tabular-nums">{{ item.time }}{{ agenda && category ? ' · ' + category : '' }}</span>
  </EventCalendarEvent>
  <template v-if="cell && editable && (timed || span)">
    <EventCalendarResizeStart
      v-if="!item.continuesBefore"
      :value="item.key + '/start'" :event-id="item.event.id" :cell="cell" :style="style"
      :class="cn(grip, timed ? 'inset-s-[calc(var(--ec-card-start)+20%)] top-[var(--ec-card-top)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize'
        : 'inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize')"
    />
    <EventCalendarResizeEnd
      v-if="!item.continuesAfter"
      :value="item.key + '/end'" :event-id="item.event.id" :cell="cell" :style="style"
      :class="cn(grip, timed ? 'inset-s-[calc(var(--ec-card-start)+20%)] top-[calc(var(--ec-card-top)+var(--ec-card-height)-0.5rem)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize'
        : 'inset-s-[calc(var(--ec-card-start)+var(--ec-card-width)-0.5rem)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize')"
    />
  </template>
</template>
