<script lang="ts">
  import type { Snippet } from "svelte"
  import { calendarViews, entryLabel, type EventCalendarState, type EventInput, type View } from "$lib/components/keyframery/core/event-calendar-core"
  import { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { cn } from "$lib/utils"
  import EventCalendarAgenda from "./event-calendar-agenda.svelte"
  import EventCalendarAgendaGroup from "./event-calendar-agenda-group.svelte"
  import EventCalendarAgendaList from "./event-calendar-agenda-list.svelte"
  import EventCalendarAgendaItem from "./event-calendar-agenda-item.svelte"
  import EventCalendarCreate from "./event-calendar-create.svelte"
  import EventCalendarDateTrigger from "./event-calendar-date-trigger.svelte"
  import EventCalendarDayButton from "./event-calendar-day-button.svelte"
  import EventCalendarDayStrip from "./event-calendar-day-strip.svelte"
  import EventCalendarEmpty from "./event-calendar-empty.svelte"
  import EventCalendarFiltersTrigger from "./event-calendar-filters-trigger.svelte"
  import EventCalendarHeading from "./event-calendar-heading.svelte"
  import EventCalendarNext from "./event-calendar-next.svelte"
  import EventCalendarPreview from "./event-calendar-preview.svelte"
  import EventCalendarPrevious from "./event-calendar-previous.svelte"
  import EventCalendarStatus from "./event-calendar-status.svelte"
  import EventCalendarToday from "./event-calendar-today.svelte"
  import EventCalendarToolbar from "./event-calendar-toolbar.svelte"
  import EventCalendarViewTrigger from "./event-calendar-view-trigger.svelte"
  import ScheduleCard from "./schedule-card.svelte"
  import ScheduleDetails from "./schedule-details.svelte"
  import ScheduleGrid from "./schedule-grid.svelte"
  import ScheduleOverlay from "./schedule-overlay.svelte"
  import { border, eventCalendarPress, keyClass, primary } from "./styles"

  let { state, editorFields }: { state: EventCalendarState; editorFields?: Snippet<[EventInput]> } = $props()
  let prev: unknown[] = []
  let cached: ReturnType<typeof calendarModel>
  const model = $derived.by(() => {
    const keys = [state.options, state.date, state.view, state.compact, state.visibleRange, state.fetchRange,
      state.events, state.now, state.visibleCalendarIds, state.overlay, state.inheritedLocale, state.timeZone, state.api]
    if (!cached || keys.some((key, index) => key !== prev[index])) {
      prev = keys
      cached = calendarModel(state)
    }
    return cached
  })
  const views = $derived(state.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews)
  const panel = $derived(state.options.presentation === "panel" && model.overlayEvent)
</script>

<EventCalendarToolbar class="grid gap-2 px-0.5 pb-3">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="min-w-0">
      {#if state.options.label}<p class="text-xs font-medium text-muted-foreground">{state.options.label}</p>{/if}
      <EventCalendarHeading class="text-xl font-semibold tracking-tight @min-[900px]:text-[1.65rem]">{model.heading}</EventCalendarHeading>
    </div>
    {#if model.ready}<EventCalendarCreate class={primary}><span aria-hidden="true" class="text-base leading-3">+</span> New event</EventCalendarCreate>{/if}
  </div>
  <div class="flex flex-wrap items-center gap-1.5">
    <EventCalendarPrevious class={keyClass}><span aria-hidden="true" class="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
    <EventCalendarNext class={keyClass}><span aria-hidden="true" class="text-base rtl:rotate-180">›</span></EventCalendarNext>
    <EventCalendarToday class={keyClass}>Today</EventCalendarToday>
    <EventCalendarDateTrigger class={keyClass}>Go to date</EventCalendarDateTrigger>
    {#if state.options.calendars?.length}<EventCalendarFiltersTrigger class={keyClass}>Calendars</EventCalendarFiltersTrigger>{/if}
    <span class="min-w-0 px-1 text-[11px] text-muted-foreground">{state.timeZone}</span>
    <EventCalendarViewTrigger class="ms-auto">
      <select aria-label="Calendar view" value={state.view} class={cn(keyClass, "capitalize")}
        onchange={(event) => state.api.setView(event.currentTarget.value as View, { reason: "view-select", event })}>
        {#each views as view (view)}<option value={view}>{view[0].toUpperCase() + view.slice(1)}</option>{/each}
      </select>
    </EventCalendarViewTrigger>
  </div>
</EventCalendarToolbar>
<div class={cn("overflow-hidden rounded-xl border", border)}>
  {#if model.strip.length > 0}<EventCalendarDayStrip class={cn("flex border-b", border)}>
    {#each model.strip as day (day.date)}<EventCalendarDayButton value={day.date}
      aria-label={day.label} class={cn("grid min-h-11 min-w-0 flex-1 place-content-center border-e text-[11px] last:border-e-0 aria-pressed:bg-accent", border, eventCalendarPress)}>
      <span class="text-muted-foreground">{day.weekday}</span><strong>{day.number}</strong>
    </EventCalendarDayButton>{/each}
  </EventCalendarDayStrip>{/if}
  <div class="flex min-w-0 @max-[660px]:flex-col">
    <div class="min-w-0 flex-1">
      {#if model.invalidZone}<EventCalendarStatus class="p-4">Choose a supported IANA time zone.</EventCalendarStatus>{/if}
      {#if !model.ready && !model.invalidZone}<EventCalendarStatus class="p-4 text-muted-foreground">Loading schedule…</EventCalendarStatus>{/if}
      <ScheduleGrid {state} {model} />
      {#if model.agenda.length}
        <EventCalendarAgenda class={cn("grid gap-4 p-3", state.view === "month" && "border-t", border)} data-period-motion={state.direction}>
          {#each model.agenda as { day, cards } (day.date)}<EventCalendarAgendaGroup value={day.date} aria-label={day.label} class="grid gap-2">
            <h3 class="text-[13px] font-semibold">{day.label}</h3>
            {#if cards.length}
              <EventCalendarAgendaList value={day.date} class="grid gap-1.5">
                {#each cards as item (item.key)}<EventCalendarAgendaItem value={item.key}><ScheduleCard {item} {state} /></EventCalendarAgendaItem>{/each}
              </EventCalendarAgendaList>
            {:else}
              <EventCalendarEmpty class="text-xs text-muted-foreground">No events scheduled.</EventCalendarEmpty>
            {/if}
          </EventCalendarAgendaGroup>{/each}
        </EventCalendarAgenda>
      {/if}
      {#if state.view === "year"}
        <div class="grid grid-cols-4 gap-4 p-3 @max-[900px]:grid-cols-3 @max-[660px]:grid-cols-2 @max-[420px]:grid-cols-1">
          {#each model.groups as { month, label, days, columns } (month)}
            <section aria-label={label} class={cn("min-w-0 rounded-lg border p-2", border)}>
              <h3 class="mb-2 text-xs font-semibold">{label}</h3>
              <div class="grid gap-0.5" style:grid-template-columns={`repeat(${columns}, minmax(0,1fr))`}>
                {#each days as { day, count } (day.date)}
                  {#if day.date.slice(0, 7) !== month.slice(0, 7)}
                    <span aria-hidden="true"></span>
                  {:else}
                    <EventCalendarDayButton value={day.date}
                      aria-label={`${day.label}, ${count} ${count === 1 ? "event" : "events"}`}
                      class={cn("grid h-7 place-items-center rounded text-[11px] tabular-nums hover:bg-accent aria-current:bg-accent", eventCalendarPress,
                        count > 0 && "font-bold decoration-[var(--event-calendar-accent,var(--primary))] underline underline-offset-2")}
                    >{day.number}</EventCalendarDayButton>
                  {/if}
                {/each}
              </div>
            </section>
          {/each}
        </div>
      {/if}
    </div>
    {#if panel}<aside aria-label={panel.title} class={cn(
      "w-60 shrink-0 border-s bg-muted/30 p-4 @max-[660px]:w-full @max-[660px]:border-s-0 @max-[660px]:border-t", border,
    )}>
      <div class="mb-2 flex items-center justify-between gap-2">
        <h3 class="text-sm font-semibold">{panel.title}</h3>
        <button type="button" class={keyClass} aria-label="Close event details" onclick={() => state.api.setOverlay(null)}>×</button>
      </div>
      <ScheduleDetails {state} {model} />
    </aside>{/if}
  </div>
</div>
{#if state.options.busy}<EventCalendarStatus class="px-2 pt-2 text-xs text-muted-foreground">Loading events…</EventCalendarStatus>{/if}
{#if model.invalidCount > 0}<EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{model.invalidCount} invalid event records.</EventCalendarStatus>{/if}
{#if state.error && state.overlay?.kind !== "editor" && state.overlay?.kind !== "remove"}<EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{state.error}</EventCalendarStatus>{/if}
{#if state.keyboardEdit}<EventCalendarStatus class="px-2 pt-2 text-xs">{entryLabel(state.keyboardEdit.candidate, state.timeZone, model.locale)}. Enter to apply or Escape to cancel.</EventCalendarStatus>{/if}
<EventCalendarPreview class="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-sm border-2 border-ring bg-accent/50 data-[invalid=true]:border-destructive" />
<ScheduleOverlay {state} {model} {editorFields} />
