<script lang="ts">
  import { calendarSettings, type EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Calendar, CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious } from "$lib/components/keyframery/calendar"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Dialog, DialogContent, DialogTitle } from "$lib/components/keyframery/dialog"
  import { EventCalendarOverflow } from "$lib/components/keyframery/event-calendar"
  import { eventAnchor } from "$lib/components/keyframery/event-calendar/format"
  import ScheduleFocusInside from "$lib/components/keyframery/event-calendar/schedule-focus-inside.svelte"
  import { Popover, PopoverContent, PopoverTitle } from "$lib/components/keyframery/popover"

  import CalendarCard from "./calendar-card.svelte"
  import { useCalendarCopy } from "./calendar-copy"
  import CalendarDetailsPopover from "./calendar-details-popover.svelte"
  import CalendarEditor from "./calendar-editor.svelte"
  import CalendarRemoveConfirm from "./calendar-remove-confirm.svelte"

  type Anchors = { date: () => HTMLElement | null; filters: () => HTMLElement | null; frame: () => HTMLElement | null }
  let { state, model, anchors }: { state: EventCalendarState; model: ReturnType<typeof calendarModel>; anchors: Anchors } = $props()
  const copy = useCalendarCopy()
  const overlay = $derived(state.overlay)
  const details = $derived(overlay?.kind === "details" || overlay?.kind === "remove" && overlay.from === "details")
  const eventCard = eventAnchor(() => anchors.frame(), () => state.overlay?.kind === "remove" ? state.overlay.event.id : undefined)
  const trigger = { getBoundingClientRect: () => (state.overlay?.kind === "date" ? anchors.date() : anchors.filters())?.getBoundingClientRect() ?? new DOMRect() }
  const weekStartsOn = $derived(calendarSettings(state.options, state.inheritedLocale).weekStartsOn)
  const close = () => state.api.setOverlay(null)
</script>

{#if overlay}
  {#if details}
    {#if model.overlayEvent}<CalendarDetailsPopover {state} {model} frame={anchors.frame} />{/if}
  {:else if overlay.kind === "remove" && overlay.from === "event"}
    <CalendarRemoveConfirm {state} {model} anchor={eventCard} />
  {:else if overlay.kind === "date" || overlay.kind === "filters"}
    <Popover open onOpenChange={(open) => { if (!open) close() }}>
      <PopoverContent anchor={trigger} side="bottom" align="start" class={overlay.kind === "date" ? "w-auto p-2" : "w-60"}>
        <PopoverTitle class={overlay.kind === "date" ? "sr-only" : "text-[13px]"}>{copy(overlay.kind === "date" ? "Go to date" : "Calendars")}</PopoverTitle>
        {#if overlay.kind === "date"}
          <ScheduleFocusInside>
            <Calendar value={state.date} locale={model.locale} min={state.options.minDate} max={state.options.maxDate} {weekStartsOn}
              onValueChange={(date, change) => {
                if (typeof date === "string" && state.api.setDate(date, { reason: "date-select", event: change.event }).accepted) close()
              }}>
              <CalendarHeader>
                <CalendarPrevious aria-label={copy("Previous month")} />
                <CalendarHeading />
                <CalendarNext aria-label={copy("Next month")} />
              </CalendarHeader>
              <div class="flex gap-4"><CalendarGrid offset={0} /></div>
            </Calendar>
          </ScheduleFocusInside>
        {:else}
          <ScheduleFocusInside>
            <div class="grid gap-2.5 pt-1 text-[13px]">
              {#each state.options.calendars ?? [] as choice (choice.id)}
                <label class="flex cursor-pointer items-center gap-2.5">
                  <Checkbox checked={state.visibleCalendarIds === null || state.visibleCalendarIds.includes(choice.id)}
                    onCheckedChange={(_, change) => state.api.toggleCalendar(choice.id, { reason: "filter-change", event: change.event })} />
                  {choice.label}
                </label>
              {/each}
            </div>
          </ScheduleFocusInside>
        {/if}
      </PopoverContent>
    </Popover>
  {:else}
    {@const title = overlay.kind === "overflow" ? copy("Events on {date}", { date: overlay.date })
      : copy(overlay.kind === "editor" && overlay.editor.id ? "Edit event" : "New event")}
    <Dialog open onOpenChange={(open) => { if (!open && state.overlay?.kind !== "remove") close() }}>
      <DialogContent class="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
        <DialogTitle>{title}</DialogTitle>
        {#if overlay.kind === "overflow"}
          <EventCalendarOverflow class="grid max-h-72 gap-1.5 overflow-y-auto">
            {#each model.overlayCards as item (item.key)}<CalendarCard {item} {state} />{/each}
          </EventCalendarOverflow>
        {/if}
        {#if overlay.kind === "editor"}
          {#key overlay.editor.id ?? "new"}<CalendarEditor {state} draft={overlay.editor.draft} />{/key}
        {/if}
      </DialogContent>
    </Dialog>
  {/if}
{/if}
