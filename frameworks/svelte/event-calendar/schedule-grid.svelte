<script lang="ts">
  import { css } from "@ui-sdk/core"
  import { untrack } from "svelte"
  import type { EventCalendarState, View } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { cn } from "$lib/utils"
  import EventCalendarColumnHeader from "./event-calendar-column-header.svelte"
  import EventCalendarGrid from "./event-calendar-grid.svelte"
  import EventCalendarRow from "./event-calendar-row.svelte"
  import EventCalendarTimeRail from "./event-calendar-time-rail.svelte"
  import EventCalendarViewport from "./event-calendar-viewport.svelte"
  import ScheduleCell from "./schedule-cell.svelte"
  import { border, muted, rowClass, surface } from "./styles"

  let { state: calendar, model }: { state: EventCalendarState; model: ReturnType<typeof calendarModel> } = $props()
  const view = $derived(calendar.view)
  const month = $derived(view === "month")
  let viewport: HTMLDivElement | null = $state(null)
  const remembered: Partial<Record<View, number>> = {}
  $effect(() => {
    const element = viewport
    const currentView = view
    const timed = model.timed
    const scrollRow = model.scrollRow
    if (!element || !timed) return
    untrack(() => {
      const initial = element.querySelector<HTMLElement>('[data-initial-time]')
      const header = element.querySelector<HTMLElement>('[data-grid-header]')
      const shelf = element.querySelector<HTMLElement>('[data-all-day-row]')
      if (initial && Number.isInteger(scrollRow)) {
        const top = initial.offsetTop - (header?.offsetHeight ?? 0) - (shelf?.offsetHeight ?? 0)
        element.scrollTop = remembered[currentView] ?? top
      }
    })
  })
</script>

{#if model.rows.length}
  <EventCalendarViewport bind:ref={viewport}
    class={cn("relative min-w-0 flex-1 overflow-auto overscroll-contain", model.timed && "max-h-[42rem] @max-[660px]:max-h-[29rem]")}
    onscroll={(event) => { if (model.timed) remembered[view] = event.currentTarget.scrollTop }}
  >
    <EventCalendarGrid
      value={view} rows={model.rows.length} cols={model.columns} aria-label={model.heading}
      class="min-w-0"
      style={css({
        "--ec-columns": `${model.timed ? "3.4rem " : calendar.options.showWeekNumbers ? "1.65rem " : ""}repeat(${model.columns}, minmax(0, 1fr))`,
        "--ec-step": `calc(var(--event-calendar-hour-height,${calendar.options.density === "compact" ? 48 : 60}px) * ${model.snapMinutes / 60})`,
        "--ec-band-top": month ? "2rem" : "0.25rem",
        "--ec-all-day-height": `${Math.max(34, 8 + model.laneCount * 22)}px`,
      })}
    >
      <EventCalendarRow value="headers" data-grid-header="true" class={cn(rowClass, "sticky top-0 z-30 border-b", surface, border)}>
        {#if model.timed}<EventCalendarTimeRail class="grid place-items-center text-[10px] text-muted-foreground">Time</EventCalendarTimeRail>{/if}
        {#if month && calendar.options.showWeekNumbers}<span aria-hidden="true"></span>{/if}
        {#each model.headers as day (day.date)}<EventCalendarColumnHeader
          value={day.date} aria-label={model.timed ? day.label : day.weekday}
          class={cn("flex min-w-0 items-center gap-2 border-s px-2 text-[11px] text-muted-foreground", border, model.timed ? "h-10" : "h-8",
            model.timed && day.date === calendar.date && muted)}
        >{day.weekday}{#if model.timed}<strong class="text-sm font-semibold text-foreground">{day.number}</strong>{/if}</EventCalendarColumnHeader>{/each}
      </EventCalendarRow>
      {#if model.timed}<EventCalendarRow value="all-day" data-all-day-row="true" class={cn(rowClass,
        "sticky top-10 z-20 h-[var(--ec-all-day-height)] border-b", surface, border)}>
        <EventCalendarTimeRail class="self-center px-2 text-[10px] text-muted-foreground">All day</EventCalendarTimeRail>
        {#each model.rows[0].cells as item (item.value)}<ScheduleCell {item} state={calendar} month={false} />{/each}
      </EventCalendarRow>{/if}
      {#key calendar.sequence}
        <div role="presentation" data-period-motion={calendar.direction}>
          {#each model.rows.slice(model.timed ? 1 : 0) as row, index (row.key)}
            <EventCalendarRow value={row.key}
              data-initial-time={model.timed && index === model.scrollRow ? "" : undefined}
              class={cn(rowClass, month ? "min-h-[5.8rem] border-b last:border-b-0 @max-[660px]:min-h-14" : "h-[var(--ec-step)]", border)}
            >
              {#if model.timed}<EventCalendarTimeRail class="relative min-w-0 tabular-nums text-muted-foreground">
                {#if row.label}<span class="absolute inset-e-2 top-1 whitespace-nowrap text-[10px]">{row.label}</span>{/if}
              </EventCalendarTimeRail>{/if}
              {#if month && row.weekNumber !== undefined}<span aria-hidden="true" class="p-1 text-[10px] text-muted-foreground">{row.weekNumber}</span>{/if}
              {#each row.cells as item (item.value)}<ScheduleCell {item} state={calendar} {month} hour={row.hour} />{/each}
            </EventCalendarRow>
          {/each}
        </div>
      {/key}
    </EventCalendarGrid>
  </EventCalendarViewport>
{/if}
