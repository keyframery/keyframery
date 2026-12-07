<script lang="ts">
  import { css } from "@ui-sdk/core"
  import { parseInstant } from "$lib/components/keyframery/core/event-calendar-date-core"
  import type { EventCalendarState, ScheduleCell } from "$lib/components/keyframery/core/event-calendar-core"
  import type { CalendarCard } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { cn } from "$lib/utils"
  import EventCalendarEvent from "$lib/components/keyframery/event-calendar/event-calendar-event.svelte"
  import EventCalendarResizeEnd from "$lib/components/keyframery/event-calendar/event-calendar-resize-end.svelte"
  import EventCalendarResizeStart from "$lib/components/keyframery/event-calendar/event-calendar-resize-start.svelte"
  import { keepTimesWhole } from "$lib/components/keyframery/event-calendar/format"
  import { cardClass, stripe } from "$lib/components/keyframery/event-calendar/styles"

  import { useCalendarCopy } from "./calendar-copy"

  let { item, cell, state }: { item: CalendarCard; cell?: ScheduleCell; state: EventCalendarState } = $props()
  const copy = useCalendarCopy()
  const timed = $derived(item.top !== undefined)
  const span = $derived(item.span !== undefined)
  const agenda = $derived(!cell)
  const month = $derived(state.view === "month")
  /* A timed event inside a month cell reads as a dot, its start and its title, with no fill. */
  const dot = $derived(span && month && !item.event.allDay && (item.span ?? 1) === 1 && !item.continuesBefore && !item.continuesAfter)
  const short = $derived(timed && !item.event.allDay && (parseInstant(item.event.end) - parseInstant(item.event.start)) / 60_000 <= 30)
  const style = $derived(css({
    "--ec-color": item.color,
    "--ec-fill": item.color ? "color-mix(in oklab,var(--event-calendar-surface,var(--background)),var(--ec-color) var(--ec-mix))" : undefined,
    "--ec-card-top": item.top === undefined ? undefined : `calc(${item.top} * var(--ec-step))`,
    "--ec-card-height": item.height === undefined ? undefined : `calc(${item.height} * var(--ec-step) - 2px)`,
    "--ec-card-start": item.offset === undefined ? "2px" : `calc(${item.offset}% + 2px)`,
    "--ec-card-width": item.width === undefined ? `calc(${item.span ?? 1} * 100% - 6px)` : `calc(${item.width}% - 8px)`,
    "--ec-card-lane": item.lane ?? 0,
  }))
  const positioned = $derived(timed ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[var(--ec-card-top)] h-[var(--ec-card-height)] w-[var(--ec-card-width)] @container/ev flex flex-col items-stretch justify-start pe-1.5 pt-1.5 pb-1 shadow-[0_0_0_1px_var(--event-calendar-surface,var(--background))]"
    : span ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-[var(--ec-card-width)] px-1.5"
      : "w-full py-2 pe-3")
  const grip = "absolute z-20 touch-none rounded-full bg-current/35 opacity-0 hover:opacity-100 group-hover:opacity-40"
  const editable = $derived(cell && state.options.editable !== false && state.options.canEditEvent?.("resize", item.event) !== false)
  const category = $derived(state.options.categories?.find((choice) => choice.id === item.event.categoryId)?.label)
</script>

<EventCalendarEvent
  value={item.key} eventId={item.event.id} {cell} aria-label={item.event.allDay ? item.name.replace(" · All day · ", ` · ${copy("All day")} · `) : item.name}
  data-agent-hidden={state.options.agentEventLabel?.(item.event) === null ? "" : undefined}
  class={cn(cardClass, (timed || agenda) && stripe, positioned, "group",
    dot && "flex items-center gap-1 bg-transparent ps-1 text-[color:var(--event-calendar-ink,var(--foreground))] hover:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_6%,transparent)] aria-pressed:bg-[var(--ec-c)]",
    item.continuesBefore && "rounded-s-none", item.continuesAfter && "rounded-e-none",
    span && month && "@max-[660px]:top-[calc(1.85rem+var(--ec-card-lane)*0.36rem)] @max-[660px]:h-1 @max-[660px]:p-0 @max-[660px]:bg-[var(--ec-c)]")}
  {style}
>
  {#if dot}
    <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-[var(--ec-c)] group-aria-pressed:bg-white @max-[660px]:hidden"></span>
    <span dir="auto" data-ec-time="" class="shrink-0 text-[10.5px] tabular-nums opacity-70 @max-[660px]:sr-only">{item.time}</span>
  {/if}
  <!-- A timed event's text, by the room inside it: the title on up to two lines over its range; under
       6rem one line of title over the start time; 30 minutes and shorter, one line of "Title · 9:30 AM".
       The time never clips; the title gives way first. -->
  {#if timed && short}
    <span class="flex min-w-0 items-baseline gap-1">
      <span dir="auto" class="min-w-0 truncate text-start text-[12px] leading-[1.25] font-semibold tracking-[-0.005em]">{item.event.title}</span>
      <span dir="auto" class="shrink-0 text-[11px] leading-[1.3] whitespace-nowrap tabular-nums opacity-75"><span aria-hidden="true" class="me-1">·</span>{item.time}</span>
    </span>
  {:else if timed}
    <span class="flex min-w-0 flex-col gap-px">
      <span dir="auto" class="min-w-0 line-clamp-2 text-start text-[12px] leading-[1.25] font-semibold tracking-[-0.005em] break-words @max-[6rem]/ev:line-clamp-1 @max-[6rem]/ev:break-all">{item.event.title}</span>
      <span dir="auto" class="text-start text-[11px] leading-[1.3] tabular-nums opacity-75">
        <span class="@max-[6rem]/ev:hidden">{keepTimesWhole(item.range)}</span>
        <span class="hidden whitespace-nowrap @max-[6rem]/ev:inline">{item.time}</span>
      </span>
    </span>
  {:else}
    <span dir="auto" class={cn("block max-w-full min-w-0 truncate text-start text-[12px] leading-[1.25] font-semibold tracking-[-0.005em]",
      span && "text-[11px] leading-5", dot && "font-medium", agenda && "text-[13px]", span && month && "@max-[660px]:sr-only")}>{item.event.title}</span>
    {#if agenda}<span dir="auto" class="block min-w-0 truncate text-start text-[11px] leading-[1.3] tabular-nums opacity-75">{item.event.allDay ? copy("All day") : item.range}{category ? " · " + category : ""}</span>{/if}
  {/if}
</EventCalendarEvent>
{#if cell && editable && (timed || (span && !dot))}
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
