<script lang="ts">
  import type { Snippet } from "svelte"
  import { calendarSettings, type EventCalendarState, type EventInput } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Calendar } from "$lib/components/keyframery/calendar"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Dialog, DialogContent, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Popover, PopoverContent, PopoverTitle } from "$lib/components/keyframery/popover"
  import EventCalendarOverflow from "./event-calendar-overflow.svelte"
  import ScheduleCard from "./schedule-card.svelte"
  import ScheduleDetails from "./schedule-details.svelte"
  import ScheduleDetailsPopover from "./schedule-details-popover.svelte"
  import ScheduleEditor from "./schedule-editor.svelte"
  import ScheduleFocusInside from "./schedule-focus-inside.svelte"
  import ScheduleRemoveConfirm from "./schedule-remove-confirm.svelte"
  import { eventAnchor } from "./format"

  type Anchors = { date: () => HTMLElement | null; filters: () => HTMLElement | null; frame: () => HTMLElement | null }
  let { state, model, editorFields, anchors }: {
    state: EventCalendarState; model: ReturnType<typeof calendarModel>; editorFields?: Snippet<[EventInput]>; anchors: Anchors
  } = $props()
  const overlay = $derived(state.overlay)
  const presentation = $derived(state.options.presentation)
  const details = $derived(overlay?.kind === "details" || overlay?.kind === "remove" && overlay.from === "details")
  const mode = $derived.by(() => {
    if (!overlay) return null
    if (details && (!model.overlayEvent || presentation === "panel")) return null
    if (details && presentation !== "dialog") return "details"
    if (overlay.kind === "remove" && overlay.from === "event") return "remove"
    if (overlay?.kind === "date" || overlay.kind === "filters") return "popover"
    return "dialog"
  })
  /* A removal asked for on the event itself (the Delete key, or an agent) asks beside its card. */
  const eventCard = eventAnchor(() => anchors.frame(), () => state.overlay?.kind === "remove" ? state.overlay.event.id : undefined)
  const trigger = { getBoundingClientRect: () => (state.overlay?.kind === "date" ? anchors.date() : anchors.filters())?.getBoundingClientRect() ?? new DOMRect() }
  const weekStartsOn = $derived(calendarSettings(state.options, state.inheritedLocale).weekStartsOn)
  const close = () => state.api.setOverlay(null)
</script>

{#if mode === "details"}
  <ScheduleDetailsPopover {state} {model} frame={anchors.frame} />
{:else if mode === "remove"}
  <ScheduleRemoveConfirm {state} {model} anchor={eventCard} />
{:else if mode === "popover" && overlay}
  <Popover open onOpenChange={(open: boolean) => { if (!open) close() }}>
    <PopoverContent anchor={trigger} side="bottom" align="start" class={overlay?.kind === "date" ? "w-auto p-2" : "w-60"}>
      <PopoverTitle class={overlay?.kind === "date" ? "sr-only" : "text-[13px]"}>{overlay?.kind === "date" ? "Go to date" : "Calendars"}</PopoverTitle>
      {#if overlay?.kind === "date"}
        <ScheduleFocusInside><Calendar
          value={state.date} locale={model.locale} min={state.options.minDate} max={state.options.maxDate} {weekStartsOn}
          onValueChange={(date, change) => {
            if (typeof date === "string" && state.api.setDate(date, { reason: "date-select", event: change.event }).accepted) close()
          }}
        /></ScheduleFocusInside>
      {:else}
        <ScheduleFocusInside><div class="grid gap-2.5 pt-1 text-[13px]">
          {#each state.options.calendars ?? [] as choice (choice.id)}<label class="flex cursor-pointer items-center gap-2.5">
            <Checkbox checked={state.visibleCalendarIds === null || state.visibleCalendarIds.includes(choice.id)}
              onCheckedChange={(_, change) => state.api.toggleCalendar(choice.id, { reason: "filter-change", event: change.event })} />
            {choice.label}
          </label>{/each}
        </div></ScheduleFocusInside>
      {/if}
    </PopoverContent>
  </Popover>
{:else if mode === "dialog" && overlay}
  <!-- Dialog content can read its snippets while the close transition is still mounted. -->
  {@const title = overlay?.kind === "details" ? model.overlayEvent?.title
    : overlay?.kind === "overflow" ? `Events on ${overlay.date}` : overlay?.kind === "editor" && overlay.editor.id ? "Edit event" : "New event"}
  <Dialog open onOpenChange={(open: boolean) => { if (!open && state.overlay?.kind !== "remove") close() }}
    modal={!details || state.compact || presentation === "dialog"}>
    <DialogContent class="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
      <DialogTitle>{title}</DialogTitle>
      {#if overlay?.kind === "overflow"}<EventCalendarOverflow class="grid max-h-72 gap-1.5 overflow-y-auto">
        {#each model.overlayCards as item (item.key)}<ScheduleCard {item} {state} />{/each}
      </EventCalendarOverflow>{/if}
      {#if details}<ScheduleDetails {state} {model} />{/if}
      {#if overlay?.kind === "editor"}
        {#key overlay.editor.id ?? "new"}<ScheduleEditor {state} draft={overlay.editor.draft} {editorFields} />{/key}
      {/if}
    </DialogContent>
  </Dialog>
{/if}
