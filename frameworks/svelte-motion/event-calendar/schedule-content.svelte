<script lang="ts">
  import type { Snippet } from "svelte"
  import { css } from "@ui-sdk/core"
  import { calendarViews, type EventCalendarOptions, type EventCalendarState, type EventInput, type View } from "$lib/components/keyframery/core/event-calendar-core"
  import { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { createToaster, ToastRegion } from "$lib/components/keyframery/toast"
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
  import { border, eventCalendarPress, keyClass, navKey, primary, rule, weekend } from "./styles"

  let { state: calendar, editorFields, events, eventFilter }: {
    state: EventCalendarState; editorFields?: Snippet<[EventInput]>
    /* The props as given, read directly: a new filter or a controlled list redraws at once. */
    events?: EventCalendarOptions["events"]; eventFilter?: EventCalendarOptions["eventFilter"]
  } = $props()
  let prev: unknown[] = []
  let cached: ReturnType<typeof calendarModel>
  const model = $derived.by(() => {
    const keys = [calendar.options, calendar.date, calendar.view, calendar.compact, calendar.visibleRange, calendar.fetchRange,
      calendar.events, calendar.now, calendar.visibleCalendarIds, calendar.overlay, calendar.inheritedLocale, calendar.timeZone,
      calendar.dragPreview, calendar.keyboardEdit, calendar.api, events, eventFilter]
    if (!cached || keys.some((key, index) => key !== prev[index])) {
      prev = keys
      /* Over the state, not a copy of it: the state reads some of its fields through getters. */
      const view: EventCalendarState = Object.create(calendar)
      Object.defineProperties(view, {
        events: { value: events ?? calendar.events },
        options: { value: { ...calendar.options, eventFilter } },
      })
      cached = calendarModel(view)
    }
    return cached
  })
  const views = $derived((calendar.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews)
    .map((view) => ({ value: view, label: view[0].toUpperCase() + view.slice(1) })))
  const panel = $derived(calendar.options.presentation === "panel" && model.overlayEvent)
  const hints = $derived(calendar.keyboardEdit
    ? [["Arrows", calendar.keyboardEdit.mode === "move" ? "move" : "resize"], ["Enter", "apply"], ["Esc", "cancel"]] : [])
  let frame: HTMLDivElement | null = $state(null)
  const trigger = (name: string) => frame?.closest('[data-slot="event-calendar"]')?.querySelector<HTMLElement>(`[data-slot="event-calendar-${name}"]`) ?? null
  const anchors = { date: () => trigger("date-trigger"), filters: () => trigger("filters-trigger"), frame: () => frame }
  function changeView(view: unknown, details: { event?: Event }) {
    if (view) calendar.api.setView(view as View, { reason: "view-select", event: details.event })
  }

  /* "Event deleted · Undo" for six seconds after each removal; Undo puts it back where it was. */
  const toaster = createToaster({ duration: 6000 })
  let shown: string | undefined
  $effect(() => {
    const removal = calendar.removal
    if (!removal) return
    const api = calendar.api
    if (shown) toaster.dismiss(shown)
    const count = removal.events.length
    shown = toaster(count === 1 ? "Event deleted" : `${count} events deleted`, {
      action: { label: "Undo", onAction: () => { api.undoRemove({ reason: "remove-undo" }) } },
    })
  })
  $effect(() => () => toaster.dismiss())
</script>

<EventCalendarToolbar class="grid gap-2.5 px-0.5 pb-3">
  <div class="flex flex-wrap items-end justify-between gap-2">
    <div class="min-w-0">
      {#if calendar.options.label}<p class="text-xs font-medium text-muted-foreground">{calendar.options.label}</p>{/if}
      <div class="flex items-center gap-1">
        <EventCalendarHeading aria-label={model.heading} class="text-xl font-semibold tracking-[-0.02em] @min-[900px]:text-[1.65rem]">
          <span aria-hidden="true" dir="auto">{model.headingParts.main}{#if model.headingParts.year}<span class="ms-[0.3em] text-muted-foreground">{model.headingParts.year}</span>{/if}</span>
        </EventCalendarHeading>
        <EventCalendarDateTrigger class={cn("inline-grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </EventCalendarDateTrigger>
      </div>
    </div>
    {#if model.ready}<EventCalendarCreate class={primary}><span aria-hidden="true" class="text-base leading-3">+</span> New event</EventCalendarCreate>{/if}
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <div class="inline-flex items-center rounded-[10px] border border-border bg-background shadow-xs">
      <EventCalendarPrevious class={navKey}><span aria-hidden="true" class="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
      <EventCalendarToday class={cn(navKey, "border-x border-border px-3")}>Today</EventCalendarToday>
      <EventCalendarNext class={navKey}><span aria-hidden="true" class="text-base rtl:rotate-180">›</span></EventCalendarNext>
    </div>
    {#if calendar.options.calendars?.length}<EventCalendarFiltersTrigger class={keyClass}>Calendars</EventCalendarFiltersTrigger>{/if}
    <EventCalendarViewTrigger class="ms-auto">
      <SegmentedControl aria-label="Calendar view" value={calendar.view} class="@max-[660px]:hidden" onValueChange={changeView}>
        {#each views as view (view.value)}<SegmentedControlItem value={view.value}>{view.label}</SegmentedControlItem>{/each}
      </SegmentedControl>
      <div class="hidden w-32 @max-[660px]:block">
        <Select value={calendar.view} items={views} onValueChange={changeView}>
          <SelectTrigger aria-label="Calendar view" class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {#each views as view (view.value)}<SelectItem value={view.value}><SelectItemText>{view.label}</SelectItemText><SelectItemIndicator /></SelectItem>{/each}
          </SelectContent>
        </Select>
      </div>
    </EventCalendarViewTrigger>
  </div>
</EventCalendarToolbar>
<div bind:this={frame} class={cn("overflow-hidden rounded-xl border", border)}>
  {#if model.strip.length > 0}<EventCalendarDayStrip class={cn("flex border-b", border)}>
    {#each model.strip as day (day.date)}<EventCalendarDayButton value={day.date}
      aria-label={day.label} class={cn("grid min-h-12 min-w-0 flex-1 place-items-center content-center gap-0.5 border-e text-[11px] last:border-e-0 aria-pressed:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_6%,transparent)]", rule, day.weekend && weekend, eventCalendarPress)}>
      <span class={cn("text-[10px] font-medium text-muted-foreground", day.today && "text-[color:var(--ec-accent)]")}>{day.weekday}</span>
      <strong class={cn("inline-grid size-6 place-items-center rounded-full text-[12.5px] font-semibold tabular-nums", day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</strong>
    </EventCalendarDayButton>{/each}
  </EventCalendarDayStrip>{/if}
  <div class="flex min-w-0 @max-[660px]:flex-col">
    <div class="min-w-0 flex-1">
      {#if model.invalidZone}<EventCalendarStatus class="p-4">Choose a supported IANA time zone.</EventCalendarStatus>{/if}
      {#if !model.ready && !model.invalidZone}<EventCalendarStatus class="p-4 text-muted-foreground">Loading schedule…</EventCalendarStatus>{/if}
      <ScheduleGrid state={calendar} {model} />
      {#if model.agenda.length}
        <EventCalendarAgenda class={cn("grid gap-5 p-4", calendar.view === "month" && "border-t", border)} data-period-motion={calendar.direction}>
          {#each model.agenda as { day, cards } (day.date)}<EventCalendarAgendaGroup value={day.date} aria-label={day.label}
            class="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 @max-[420px]:grid-cols-1">
            <h3 class="flex flex-col items-start gap-0.5 pt-1.5 text-[11px] leading-none font-medium text-muted-foreground uppercase tracking-[0.04em]">
              {day.weekday}
              <span class={cn("inline-grid h-7 min-w-7 place-items-center rounded-full px-1 text-[17px] font-semibold tracking-tight text-[color:var(--event-calendar-ink,var(--foreground))] tabular-nums normal-case",
                day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</span>
              <span class="sr-only">{day.label}</span>
            </h3>
            {#if cards.length}
              <EventCalendarAgendaList value={day.date} class="grid gap-1.5">
                {#each cards as item (item.key)}<EventCalendarAgendaItem value={item.key}><ScheduleCard {item} state={calendar} /></EventCalendarAgendaItem>{/each}
              </EventCalendarAgendaList>
            {:else}
              <EventCalendarEmpty class="self-center border-b border-dashed border-border py-2.5 text-xs text-muted-foreground">No events scheduled.</EventCalendarEmpty>
            {/if}
          </EventCalendarAgendaGroup>{/each}
        </EventCalendarAgenda>
      {/if}
      {#if calendar.view === "year"}
        <!-- Twelve small months: weekday initials, the days, today's red disc and a dot per event. -->
        <div class="grid grid-cols-4 gap-x-6 gap-y-5 p-4 @max-[900px]:grid-cols-3 @max-[660px]:grid-cols-2 @max-[420px]:grid-cols-1">
          {#each model.groups as { month, label, days, columns } (month)}
            <section aria-label={label} class="min-w-0">
              <h3 class={cn("mb-1.5 px-1 text-[13px] font-semibold tracking-tight", month.slice(0, 7) === model.todayDate.slice(0, 7) && "text-[color:var(--ec-accent)]")}>{label}</h3>
              <div class="grid" style:grid-template-columns={`repeat(${columns}, minmax(0,1fr))`}>
                {#each model.weekdays.slice(0, columns) as weekday (weekday.date)}<abbr title={weekday.label}
                  class="grid h-5 place-items-center text-[9.5px] font-medium text-muted-foreground no-underline">{weekday.narrow}</abbr>{/each}
                {#each days as { day, count, dots } (day.date)}
                  {#if day.date.slice(0, 7) !== month.slice(0, 7)}
                    <span aria-hidden="true"></span>
                  {:else}
                    <EventCalendarDayButton value={day.date}
                      aria-label={`${day.label}, ${count} ${count === 1 ? "event" : "events"}`}
                      class={cn("group/day relative grid h-8 place-items-center rounded-md text-[11.5px] tabular-nums hover:bg-accent", eventCalendarPress,
                        day.weekend && "text-muted-foreground", count > 0 && "font-semibold text-[color:var(--event-calendar-ink,var(--foreground))]")}
                    >
                      <span class={cn("-mt-1.5 grid size-[1.375rem] place-items-center rounded-full", day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</span>
                      {#if dots.length > 0}<span aria-hidden="true" class="absolute bottom-1 flex gap-[2px]">
                        {#each dots as color, index (index)}<span class="size-[3px] rounded-full bg-[var(--ec-dot)]" style={css({ "--ec-dot": color || "var(--muted-foreground)" })}></span>{/each}
                      </span>{/if}
                    </EventCalendarDayButton>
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
        <button type="button" class={keyClass} aria-label="Close event details" onclick={() => calendar.api.setOverlay(null)}>×</button>
      </div>
      <ScheduleDetails state={calendar} {model} />
    </aside>{/if}
  </div>
</div>
{#if calendar.options.busy}<EventCalendarStatus class="px-2 pt-2 text-xs text-muted-foreground">Loading events…</EventCalendarStatus>{/if}
{#if model.invalidCount > 0}<EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{model.invalidCount} invalid event records.</EventCalendarStatus>{/if}
{#if calendar.error && calendar.overlay?.kind !== "editor" && calendar.overlay?.kind !== "remove"}<EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{calendar.error}</EventCalendarStatus>{/if}
{#if calendar.keyboardEdit}<p aria-hidden="true" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2 text-[11px] text-muted-foreground">
  {#each hints as [key, label] (key)}<span class="inline-flex items-center gap-1">
    <kbd class="rounded-[4px] border border-border bg-background px-1 font-sans text-[10px] leading-4 text-foreground shadow-xs">{key}</kbd>{label}</span>{/each}
</p>{/if}
<EventCalendarPreview class="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed border-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_45%,transparent)] data-[invalid=true]:border-destructive" />
<ScheduleOverlay state={calendar} {model} {editorFields} {anchors} />
<ToastRegion {toaster} side="bottom" align="end" aria-label="Calendar notifications" />
