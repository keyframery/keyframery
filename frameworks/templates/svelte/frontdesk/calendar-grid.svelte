<script lang="ts">
  import { css } from "@ui-sdk/core"
  import { untrack } from "svelte"
  import type { EventCalendarState, View } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { cn } from "$lib/utils"
  import EventCalendarColumnHeader from "$lib/components/keyframery/event-calendar/event-calendar-column-header.svelte"
  import EventCalendarGrid from "$lib/components/keyframery/event-calendar/event-calendar-grid.svelte"
  import EventCalendarRow from "$lib/components/keyframery/event-calendar/event-calendar-row.svelte"
  import EventCalendarTimeRail from "$lib/components/keyframery/event-calendar/event-calendar-time-rail.svelte"
  import EventCalendarViewport from "$lib/components/keyframery/event-calendar/event-calendar-viewport.svelte"
  import CalendarCell from "./calendar-cell.svelte"
  import { border, rowClass, rule, surface, weekend } from "$lib/components/keyframery/event-calendar/styles"

  import { useCalendarCopy } from "./calendar-copy"

  let { state: calendar, model }: { state: EventCalendarState; model: ReturnType<typeof calendarModel> } = $props()
  const copy = useCalendarCopy()
  const view = $derived(calendar.view)
  const month = $derived(view === "month")
  const body = $derived(model.rows.slice(model.timed ? 1 : 0))
  let viewport: HTMLDivElement | null = $state(null)
  const remembered: Partial<Record<View, number>> = {}
  /* The timed view the viewport shows, kept outside the reactive graph: a scroll event can arrive after the
     calendar is torn down, and reading its deriveds then is stale (Svelte warns derived_inert). */
  let scrolling: View | null = null
  $effect(() => {
    const element = viewport
    const currentView = view
    const timed = model.timed
    const scrollRow = model.scrollRow
    scrolling = element && timed ? currentView : null
    const release = () => { scrolling = null }
    if (!element || !timed) return release
    untrack(() => {
      const initial = element.querySelector<HTMLElement>('[data-initial-time]')
      const header = element.querySelector<HTMLElement>('[data-grid-header]')
      const shelf = element.querySelector<HTMLElement>('[data-all-day-row]')
      if (initial && Number.isInteger(scrollRow)) {
        // A few pixels of the hour above, so the first hour's label isn't cut by the header.
        const top = initial.offsetTop - (header?.offsetHeight ?? 0) - (shelf?.offsetHeight ?? 0) - 10
        element.scrollTop = remembered[currentView] ?? top
      }
    })
    return release
  })
</script>

{#if model.rows.length}
  <EventCalendarViewport bind:ref={viewport}
    class={cn("relative min-w-0 flex-1 overflow-auto overscroll-contain", model.timed && "max-h-[42rem] @max-[660px]:max-h-[29rem]")}
    onscroll={(event) => { if (scrolling) remembered[scrolling] = event.currentTarget.scrollTop }}
  >
    <EventCalendarGrid
      value={view} rows={model.rows.length} cols={model.columns} aria-label={model.heading}
      class="min-w-0"
      style={css({
        "--ec-columns": `${model.timed ? "3rem " : calendar.options.showWeekNumbers ? "1.65rem " : ""}repeat(${model.columns}, minmax(0, 1fr))`,
        "--ec-step": `calc(var(--event-calendar-hour-height,${calendar.options.density === "compact" ? 48 : 60}px) * ${model.snapMinutes / 60})`,
        "--ec-band-top": month ? "2rem" : "0.25rem",
        /* Room for every visible lane and the "+N more" under it. */
        "--ec-month-lanes": Math.max(2, calendar.options.monthEventLimit ?? calendar.options.eventLimit ?? 3),
        "--ec-all-day-height": `${Math.max(34, 8 + model.laneCount * 22)}px`,
      })}
    >
      <EventCalendarRow value="headers" data-grid-header="true" class={cn(rowClass, "sticky top-0 z-30 border-b", surface, border)}>
        {#if model.timed}<EventCalendarTimeRail class="flex items-end justify-end px-1.5 pb-1.5 text-[10px] font-medium text-muted-foreground" title={calendar.timeZone}>
          <span aria-label={copy("Time zone {zone}", { zone: calendar.timeZone })}>{model.zoneLabel}</span>
        </EventCalendarTimeRail>{/if}
        {#if month && calendar.options.showWeekNumbers}<span aria-hidden="true"></span>{/if}
        {#each model.headers as day (day.date)}<EventCalendarColumnHeader
          value={day.date} aria-label={model.timed ? day.label : day.weekday}
          class={cn("flex min-w-0 items-center gap-1.5 border-s px-2 text-[11px] font-medium text-muted-foreground", rule, model.timed ? "h-11" : "h-8 text-[10.5px] tracking-[0.04em] uppercase",
            day.weekend && weekend, day.today && "text-[color:var(--ec-accent)]")}
        >{day.weekday}{#if model.timed}<strong class={cn(
          "inline-grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-semibold tabular-nums text-[color:var(--event-calendar-ink,var(--foreground))]",
          day.today && "bg-[var(--ec-accent)] text-white",
          !day.today && day.date === calendar.date && "bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_8%,transparent)]",
        )}>{day.number}</strong>{/if}</EventCalendarColumnHeader>{/each}
      </EventCalendarRow>
      {#if model.timed}<EventCalendarRow value="all-day" data-all-day-row="true" class={cn(rowClass,
        "sticky top-11 z-20 h-[var(--ec-all-day-height)] border-b", surface, border)}>
        <EventCalendarTimeRail class="self-center pe-1.5 text-end text-[10px] leading-tight text-muted-foreground">{copy("All day")}</EventCalendarTimeRail>
        <!-- Keyed by coordinate too: a day that moves to another column (compact Week) binds again. -->
        {#each model.rows[0].cells as item (`${item.value}@${item.row}:${item.col}`)}<CalendarCell {item} state={calendar} month={false}
          ghost={model.ghost} anchor={model.ghostAnchor === item.value} weekendDay={model.headers[item.col]?.weekend} />{/each}
      </EventCalendarRow>{/if}
      {#key calendar.sequence}
        <div role="presentation" data-period-motion={calendar.direction}>
          {#each body as row, index (row.key)}
            {@const now = model.timed ? row.cells.find((item) => item.now !== undefined) : undefined}
            <EventCalendarRow value={row.key}
              data-initial-time={model.timed && index === model.scrollRow ? "" : undefined}
              class={cn(rowClass, "relative", month ? "min-h-[calc(3.3rem+var(--ec-month-lanes)*1.34rem)] border-b last:border-b-0 @max-[660px]:min-h-14" : "h-[var(--ec-step)]", month ? rule : border)}
            >
              <!-- The time now, faint across every other day. -->
              {#if now}<span aria-hidden="true" class="pointer-events-none absolute inset-e-0 inset-s-[3rem] z-[11] h-px -translate-y-1/2 bg-[color-mix(in_oklab,var(--ec-accent)_38%,transparent)]"
                style:top={`calc(${now.now} * var(--ec-step))`}></span>{/if}
              {#if model.timed}<EventCalendarTimeRail class="relative min-w-0 tabular-nums text-muted-foreground">
                <!-- "9 AM", centred on its rule; the first hour sits under the header, so it has none. -->
                {#if row.hourText && index > 0}<span dir="auto" class="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10.5px] leading-none font-medium">
                  {row.hourText.hour}{#if row.hourText.period}<span class="ms-0.5 text-[9px] tracking-[0.02em]">{row.hourText.period}</span>{/if}
                </span>{:else if row.label && !row.hourText}<span class="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10px] leading-none">{row.label}</span>{/if}
                {#if now}<span aria-hidden="true" dir="auto" class="absolute inset-e-0.5 z-20 -translate-y-1/2 rounded-full bg-[var(--ec-accent)] px-1 text-[9.5px] whitespace-nowrap leading-4 font-semibold text-white tabular-nums"
                  style:top={`calc(${now.now} * var(--ec-step))`}>{now.nowLabel}</span>{/if}
              </EventCalendarTimeRail>{/if}
              {#if month && row.weekNumber !== undefined}<span aria-hidden="true" class="p-1 text-[10px] text-muted-foreground">{row.weekNumber}</span>{/if}
              {#each row.cells as item (`${item.value}@${item.row}:${item.col}`)}<CalendarCell {item} state={calendar} {month} hour={row.hour}
                bandStart={Boolean(item.background) && model.rows[(model.timed ? 1 : 0) + index - 1]?.cells[item.col]?.background !== item.background}
                ghost={model.ghost} anchor={model.ghostAnchor === item.value} weekendDay={model.headers[item.col]?.weekend} />{/each}
            </EventCalendarRow>
          {/each}
        </div>
      {/key}
    </EventCalendarGrid>
  </EventCalendarViewport>
{/if}
