<script lang="ts">
  import { getContext } from "svelte"
  import { createSubscriber } from "svelte/reactivity"
  import type { PrimitiveHandle } from "@ui-sdk/svelte/primitive"
  import { eventCalendar, type EventCalendarOptions, type EventCalendarState, type View } from "$lib/components/keyframery/core/event-calendar-core"
  import { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { createToaster, Toast, ToastAction, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "$lib/components/keyframery/toast"
  import { cn } from "$lib/utils"
  import EventCalendarAgenda from "$lib/components/keyframery/event-calendar/event-calendar-agenda.svelte"
  import EventCalendarAgendaGroup from "$lib/components/keyframery/event-calendar/event-calendar-agenda-group.svelte"
  import EventCalendarAgendaList from "$lib/components/keyframery/event-calendar/event-calendar-agenda-list.svelte"
  import EventCalendarAgendaItem from "$lib/components/keyframery/event-calendar/event-calendar-agenda-item.svelte"
  import EventCalendarCreate from "$lib/components/keyframery/event-calendar/event-calendar-create.svelte"
  import EventCalendarDateTrigger from "$lib/components/keyframery/event-calendar/event-calendar-date-trigger.svelte"
  import EventCalendarDayButton from "$lib/components/keyframery/event-calendar/event-calendar-day-button.svelte"
  import EventCalendarDayStrip from "$lib/components/keyframery/event-calendar/event-calendar-day-strip.svelte"
  import EventCalendarEmpty from "$lib/components/keyframery/event-calendar/event-calendar-empty.svelte"
  import EventCalendarFiltersTrigger from "$lib/components/keyframery/event-calendar/event-calendar-filters-trigger.svelte"
  import EventCalendarHeading from "$lib/components/keyframery/event-calendar/event-calendar-heading.svelte"
  import EventCalendarNext from "$lib/components/keyframery/event-calendar/event-calendar-next.svelte"
  import EventCalendarPreview from "$lib/components/keyframery/event-calendar/event-calendar-preview.svelte"
  import EventCalendarPrevious from "$lib/components/keyframery/event-calendar/event-calendar-previous.svelte"
  import EventCalendarStatus from "$lib/components/keyframery/event-calendar/event-calendar-status.svelte"
  import EventCalendarToday from "$lib/components/keyframery/event-calendar/event-calendar-today.svelte"
  import EventCalendarToolbar from "$lib/components/keyframery/event-calendar/event-calendar-toolbar.svelte"
  import EventCalendarViewTrigger from "$lib/components/keyframery/event-calendar/event-calendar-view-trigger.svelte"
  import { border, eventCalendarPress, keyClass, navKey, primary, rule, weekend } from "$lib/components/keyframery/event-calendar/styles"


  import CalendarCard from "./calendar-card.svelte"
  import { useCalendarCopy } from "./calendar-copy"
  import CalendarGrid from "./calendar-grid.svelte"
  import CalendarOverlay from "./calendar-overlay.svelte"

  let { events, eventFilter }: {
    /* The props as given, read directly: a new filter or a controlled list redraws at once. */
    events?: EventCalendarOptions["events"]; eventFilter?: EventCalendarOptions["eventFilter"]
  } = $props()
  const copy = useCalendarCopy()
  const handle = getContext<PrimitiveHandle<typeof eventCalendar>>(eventCalendar)
  const instance = handle.instance
  const track = createSubscriber((update) => instance.subscribe(update))
  const calendar = $derived.by(() => {
    track()
    return { ...instance.get(), api: handle.api } as EventCalendarState
  })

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
  const views = $derived((calendar.options.availableViews ?? ["month", "week", "day", "agenda"])
    .map((view) => ({ value: view, label: copy(view[0].toUpperCase() + view.slice(1)) })))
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
    shown = toaster(copy(count === 1 ? "Event deleted" : "{count} events deleted", { count }), {
      action: { label: copy("Undo"), onAction: () => { api.undoRemove({ reason: "remove-undo" }) } },
    })
  })
  $effect(() => () => toaster.dismiss())
</script>

<EventCalendarToolbar class="grid gap-2.5 px-0.5 pb-3">
  <div class="flex flex-wrap items-end justify-between gap-2">
    <div class="min-w-0">
      <div class="flex items-center gap-1">
        <EventCalendarHeading aria-label={calendar.date ? model.heading : copy("Schedule")} class="text-xl font-semibold tracking-[-0.02em] @min-[900px]:text-[1.65rem]">
          <span aria-hidden="true" dir="auto">{calendar.date ? model.headingParts.main : copy("Schedule")}{#if model.headingParts.year}<span class="ms-[0.3em] text-muted-foreground">{model.headingParts.year}</span>{/if}</span>
        </EventCalendarHeading>
        <EventCalendarDateTrigger aria-label={copy("Go to date")} class={cn("inline-grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </EventCalendarDateTrigger>
      </div>
    </div>
    {#if model.ready}<EventCalendarCreate aria-label={copy("New event")} class={primary}><span aria-hidden="true" class="text-base leading-3">+</span>{copy("New event")}</EventCalendarCreate>{/if}
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <div class="inline-flex items-center rounded-[10px] border border-border bg-background shadow-xs">
      <EventCalendarPrevious aria-label={copy("Previous period")} class={navKey}><span aria-hidden="true" class="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
      <EventCalendarToday aria-label={copy("Today")} class={cn(navKey, "border-x border-border px-3")}>{copy("Today")}</EventCalendarToday>
      <EventCalendarNext aria-label={copy("Next period")} class={navKey}><span aria-hidden="true" class="text-base rtl:rotate-180">›</span></EventCalendarNext>
    </div>
    {#if calendar.options.calendars?.length}<EventCalendarFiltersTrigger aria-label={copy("Calendars")} class={keyClass}>{copy("Calendars")}</EventCalendarFiltersTrigger>{/if}
    <EventCalendarViewTrigger class="ms-auto">
      <SegmentedControl aria-label={copy("Calendar view")} value={calendar.view} class="@max-[660px]:hidden" onValueChange={changeView}>
        {#each views as view (view.value)}<SegmentedControlItem value={view.value}>{view.label}</SegmentedControlItem>{/each}
      </SegmentedControl>
      <div class="hidden w-32 @max-[660px]:block">
        <Select value={calendar.view} items={views} onValueChange={changeView}>
          <SelectTrigger aria-label={copy("Calendar view")} class="w-full"><SelectValue /></SelectTrigger>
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
      {#if model.invalidZone}<EventCalendarStatus class="p-4">{copy("Choose a supported IANA time zone.")}</EventCalendarStatus>{/if}
      {#if !model.ready && !model.invalidZone}<EventCalendarStatus class="p-4 text-muted-foreground">{copy("Loading schedule…")}</EventCalendarStatus>{/if}
      <CalendarGrid state={calendar} {model} />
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
                {#each cards as item (item.key)}<EventCalendarAgendaItem value={item.key}><CalendarCard {item} state={calendar} /></EventCalendarAgendaItem>{/each}
              </EventCalendarAgendaList>
            {:else}
              <EventCalendarEmpty class="self-center border-b border-dashed border-border py-2.5 text-xs text-muted-foreground">{copy("No events scheduled.")}</EventCalendarEmpty>
            {/if}
          </EventCalendarAgendaGroup>{/each}
        </EventCalendarAgenda>
      {/if}
    </div>
  </div>
</div>
{#if calendar.options.busy}<EventCalendarStatus class="px-2 pt-2 text-xs text-muted-foreground">{copy("Loading events…")}</EventCalendarStatus>{/if}
{#if model.invalidCount > 0}<EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{copy("{count} invalid event records.", { count: model.invalidCount })}</EventCalendarStatus>{/if}
{#if calendar.error && calendar.overlay?.kind !== "editor" && calendar.overlay?.kind !== "remove"}<EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{copy(calendar.error)}</EventCalendarStatus>{/if}
{#if calendar.keyboardEdit}<p aria-hidden="true" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2 text-[11px] text-muted-foreground">
  {#each hints as [key, label] (key)}<span class="inline-flex items-center gap-1">
    <kbd class="rounded-[4px] border border-border bg-background px-1 font-sans text-[10px] leading-4 text-foreground shadow-xs">{copy(key)}</kbd>{copy(label)}</span>{/each}
</p>{/if}
<EventCalendarPreview class="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed border-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_45%,transparent)] data-[invalid=true]:border-destructive" />
<CalendarOverlay state={calendar} {model} {anchors} />
<ToastRegion {toaster} side="bottom" align="end" aria-label={copy("Calendar notifications")}>
  {#snippet children(item)}
    <Toast>
      <div class="flex min-w-0 flex-1 flex-col gap-1 py-0.5"><ToastTitle /><ToastDescription /></div>
      {#if item.action}<ToastAction />{/if}
      {#if item.dismissible !== false}<ToastClose aria-label={copy("Dismiss")} />{/if}
    </Toast>
  {/snippet}
</ToastRegion>
