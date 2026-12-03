<script lang="ts">
  import { css } from "@ui-sdk/core"
  import type { EventCalendarState, ScheduleCell } from "$lib/components/keyframery/core/event-calendar-core"
  import type { CalendarCard } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { cn } from "$lib/utils"
  import EventCalendarEvent from "./event-calendar-event.svelte"
  import EventCalendarResizeStart from "./event-calendar-resize-start.svelte"
  import EventCalendarResizeEnd from "./event-calendar-resize-end.svelte"
  import { cardClass } from "./styles"

  let { item, cell, state }: { item: CalendarCard; cell?: ScheduleCell; state: EventCalendarState } = $props()
  const timed = $derived(item.top !== undefined)
  const span = $derived(item.span !== undefined)
  const agenda = $derived(!cell)
  const style = $derived(css({
    "--ec-color": item.color,
    "--ec-fill": item.color ? "color-mix(in oklab,var(--event-calendar-surface,var(--background)),var(--ec-color) 18%)" : undefined,
    "--ec-card-top": item.top === undefined ? undefined : `calc(${item.top} * var(--ec-step))`,
    "--ec-card-height": item.height === undefined ? undefined : `calc(${item.height} * var(--ec-step) - 2px)`,
    "--ec-card-start": item.offset === undefined ? "3px" : `calc(${item.offset}% + 3px)`,
    "--ec-card-width": item.width === undefined ? `calc(${item.span ?? 1} * 100% - 6px)` : `calc(${item.width}% - 6px)`,
    "--ec-card-lane": item.lane ?? 0,
  }))
  const positioned = $derived(timed ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[var(--ec-card-top)] h-[var(--ec-card-height)] w-[var(--ec-card-width)] flex flex-col items-start justify-start px-1.5 py-1"
    : span ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-[var(--ec-card-width)] px-1.5"
      : "w-full px-2.5 py-2.5")
  const grip = "absolute z-20 touch-none rounded-full bg-current/35 opacity-0 hover:opacity-100 group-hover:opacity-40"
  const editable = $derived(state.options.editable !== false && state.options.canEditEvent?.("resize", item.event) !== false)
  const category = $derived(state.options.categories?.find((choice) => choice.id === item.event.categoryId)?.label)
</script>

<EventCalendarEvent
  value={item.key} eventId={item.event.id} {cell} aria-label={item.name}
  data-agent-hidden={state.options.agentEventLabel?.(item.event) === null ? "" : undefined}
  class={cn(cardClass, positioned, "group", item.continuesBefore && "rounded-s-none border-s-transparent", item.continuesAfter && "rounded-e-none",
    span && state.view === "month" && "@max-[660px]:top-[calc(1.85rem+var(--ec-card-lane)*0.36rem)] @max-[660px]:h-1 @max-[660px]:p-0 @max-[660px]:bg-[var(--ec-color,var(--primary))]")}
  {style}
>
  <span class={cn("max-w-full text-[11px] leading-[1.25] font-semibold", timed ? "line-clamp-2" : "block truncate", agenda && "text-[13px]", span && state.view === "month" && "@max-[660px]:sr-only")}>{item.event.title}</span>
  {#if timed || agenda}<span class="block truncate text-[10px] leading-[1.3] text-muted-foreground tabular-nums">{item.time}{agenda && category ? " · " + category : ""}</span>{/if}
</EventCalendarEvent>
{#if cell && editable && (timed || span)}
  {#if !item.continuesBefore}<EventCalendarResizeStart
    value={item.key + "/start"} eventId={item.event.id} {cell} {style}
    class={cn(grip, timed ? "inset-s-[calc(var(--ec-card-start)+20%)] top-[var(--ec-card-top)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize"
      : "inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize")}
  />{/if}
  {#if !item.continuesAfter}<EventCalendarResizeEnd
    value={item.key + "/end"} eventId={item.event.id} {cell} {style}
    class={cn(grip, timed ? "inset-s-[calc(var(--ec-card-start)+20%)] top-[calc(var(--ec-card-top)+var(--ec-card-height)-0.5rem)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize"
      : "inset-s-[calc(var(--ec-card-start)+var(--ec-card-width)-0.5rem)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize")}
  />{/if}
{/if}
