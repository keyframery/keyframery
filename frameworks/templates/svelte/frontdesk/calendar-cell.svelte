<script lang="ts">
  import { css } from "@ui-sdk/core"
  import type { EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { CalendarCell, Ghost } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { cn } from "$lib/utils"
  import EventCalendarCell from "$lib/components/keyframery/event-calendar/event-calendar-cell.svelte"
  import EventCalendarDateButton from "$lib/components/keyframery/event-calendar/event-calendar-date-button.svelte"
  import EventCalendarMore from "$lib/components/keyframery/event-calendar/event-calendar-more.svelte"
  import EventCalendarNow from "$lib/components/keyframery/event-calendar/event-calendar-now.svelte"
  import EventCard from "./calendar-card.svelte"
  import CalendarReadout from "./calendar-readout.svelte"
  import { eventCalendarPress, hatch, muted, offHours, rule, weekend } from "$lib/components/keyframery/event-calendar/styles"

  import { useCalendarCopy } from "./calendar-copy"

  let { item, state, month, hour, ghost, anchor, weekendDay, bandStart }: {
    item: CalendarCell; state: EventCalendarState; month: boolean; hour?: boolean
    ghost: Ghost | null; anchor: boolean; weekendDay?: boolean; bandStart?: boolean
  } = $props()
  const copy = useCalendarCopy()
  const cell = $derived({ value: item.value, row: item.row, col: item.col, date: item.date, instant: item.instant, unavailable: item.unavailable })
  const more = $derived(month && item.more.length ? state.options.monthOverflow?.format(item.more.length, item.date) : undefined)
  const label = $derived(item.label.replace(/ · (All day|Unavailable)$/, (_, text: string) => ` · ${copy(text)}`))
  const color = $derived(ghost ? state.options.categories?.find((choice) => choice.id === ghost.after.categoryId)?.color : undefined)
  const tone = $derived((item.unavailable || item.background) ? cn(offHours, hatch) : item.outside ? muted : weekendDay ? weekend : item.offHours && offHours)
  /* At the edge that moves: above for a move or a new start, below for a new end and for keyboard moves,
     so the event being moved stays readable. */
  const readoutPlace = $derived(ghost && (ghost.keyboard || ghost.mode === "end" || ghost.mode === "create")
    ? "inset-s-0 top-[calc(100%+5px)]" : "inset-s-0 bottom-[calc(100%+5px)]")
</script>

<EventCalendarCell
  {...cell} aria-label={label + (item.background ? " · " + item.background : "")}
  data-events={item.ids.length ? JSON.stringify(item.ids) : undefined}
  data-background={item.background} title={item.background}
  data-ghost={item.ghostCover ? "" : undefined}
  class={cn(
    "relative min-w-0 border-s outline-none hover:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_3%,transparent)] focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    rule, hour && "border-t", tone,
    "aria-selected:bg-accent aria-disabled:cursor-not-allowed",
    /* A month or all-day landing: the covered days take a dashed outline. */
    "data-ghost:bg-[color-mix(in_oklab,var(--ec-ghost)_10%,transparent)] data-ghost:outline-dashed data-ghost:outline-[1.5px] data-ghost:-outline-offset-[3px] data-ghost:outline-[color-mix(in_oklab,var(--ec-ghost)_70%,transparent)]",
    ghost?.message && "data-ghost:outline-destructive",
  )}
  style={css({ "--ec-ghost": item.ghostCover || item.ghost ? color ?? "var(--event-calendar-ink,var(--foreground))" : undefined })}
>
  {#if month}<EventCalendarDateButton value={item.date} aria-label={label} class={cn(
    "m-1 inline-grid size-6 place-items-center rounded-full text-[11.5px] font-medium tabular-nums hover:bg-accent",
    item.date === state.date && !item.today && "bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_9%,transparent)] font-semibold",
    item.today && "bg-[var(--ec-accent)] font-semibold text-white hover:bg-[var(--ec-accent)]",
    item.outside && !item.today && "opacity-50", eventCalendarPress,
  )}>{item.text}</EventCalendarDateButton>{/if}
  <!-- A background range names itself once, at its top. -->
  {#if bandStart && item.background}<span aria-hidden="true" class="pointer-events-none absolute inset-x-1.5 top-0.5 truncate text-[10px] leading-3 font-medium text-muted-foreground">{item.background}</span>{/if}
  {#each item.cards as card (card.key)}<EventCard item={card} {cell} {state} />{/each}
  {#if item.more.length > 0}<EventCalendarMore
    value={item.value + "/more"} date={item.date} ids={item.more}
    aria-label={more?.label ?? copy("Show {count} more events on {date}", { count: item.more.length, date: item.date })}
    class={cn(
      "absolute z-20 rounded-[5px] px-1 text-[10.5px] leading-4 font-medium text-muted-foreground hover:bg-accent hover:text-foreground",
      month ? "inset-s-1 bottom-1" : "inset-e-1 bottom-0 border border-border bg-background shadow-xs",
      month && "@max-[660px]:leading-3", eventCalendarPress,
    )}
  ><bdi dir="ltr">{more?.count ?? `+${copy("{count}", { count: item.more.length })}`}</bdi><span class="max-sm:sr-only"> {more?.more ?? copy("more")}</span></EventCalendarMore>{/if}
  {#if item.ghost}<span aria-hidden="true" data-slot="event-calendar-ghost" data-invalid={ghost?.message ? "true" : "false"}
    class={cn(
      "pointer-events-none absolute inset-s-[2px] z-[15] w-[calc(100%-8px)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed",
      "border-[color-mix(in_oklab,var(--ec-ghost)_75%,transparent)] bg-[color-mix(in_oklab,var(--ec-ghost)_9%,transparent)]",
      "data-[invalid=true]:border-destructive data-[invalid=true]:bg-[color-mix(in_oklab,var(--destructive)_8%,transparent)]",
    )}
    style:top={`calc(${item.ghost.top} * var(--ec-step))`} style:height={`calc(${item.ghost.height} * var(--ec-step) - 2px)`}
  >
    {#if item.ghost.first && ghost}<CalendarReadout {ghost} class={readoutPlace} />{/if}
  </span>{/if}
  {#if anchor && ghost && !item.ghost}<CalendarReadout {ghost} class="inset-e-1 top-1" />{/if}
  {#if item.now !== undefined}<EventCalendarNow value={item.value + "/now"} position={item.now}
    class={cn(
      "pointer-events-none absolute inset-s-0 inset-e-0 top-[calc(var(--event-calendar-now-position)*var(--ec-step))] z-[12] h-[1.5px] -translate-y-1/2 bg-[var(--ec-accent)]",
      /* The keyframe diamond: the playhead on the day's timeline. */
      "before:absolute before:-start-[4.5px] before:top-1/2 before:size-2 before:-translate-y-1/2 before:rotate-45 before:rounded-[1.5px] before:bg-[var(--ec-accent)]",
    )}>
    <span class="sr-only">{item.nowLabel}</span>
  </EventCalendarNow>{/if}
</EventCalendarCell>
