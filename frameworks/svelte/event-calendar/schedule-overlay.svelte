<script lang="ts">
  import type { Snippet } from "svelte"
  import type { EventCalendarState, EventInput } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Calendar } from "$lib/components/keyframery/calendar"
  import { Dialog, DialogContent, DialogTitle } from "$lib/components/keyframery/dialog"
  import EventCalendarOverflow from "./event-calendar-overflow.svelte"
  import ScheduleCard from "./schedule-card.svelte"
  import ScheduleDetails from "./schedule-details.svelte"
  import ScheduleEditor from "./schedule-editor.svelte"
  import { keyClass } from "./styles"

  let { state, model, editorFields }: { state: EventCalendarState; model: ReturnType<typeof calendarModel>; editorFields?: Snippet<[EventInput]> } = $props()
  const overlay = $derived(state.overlay)
  const close = () => state.api.setOverlay(null)
  const onOpenChange = (open: boolean) => { if (!open) close() }
</script>

{#if overlay?.kind === "remove"}
  {@const question = overlay?.kind === "remove"
    ? `Remove ${overlay.event.title} on ${overlay.event.start.slice(0, 10)}?`
    : "Remove event?"}
  <AlertDialog open {onOpenChange}>
    <AlertDialogContent>
      <AlertDialogTitle>{question}</AlertDialogTitle>
      <AlertDialogDescription>This removes the event from the schedule.</AlertDialogDescription>
      {#if state.error}<p role="alert" class="text-sm text-destructive">{state.error}</p>{/if}
      <div class="flex justify-end gap-2">
        <AlertDialogClose value="cancel" class={keyClass}>Cancel</AlertDialogClose>
        <Button type="button" variant="destructive" data-agent-confirm={question} onclick={(event) => state.api.confirmRemove({ reason: "remove-confirm", event })}>Confirm event removal</Button>
      </div>
    </AlertDialogContent>
  </AlertDialog>
{:else if overlay && (overlay?.kind !== "details" || (model.overlayEvent && state.options.presentation !== "panel"))}
  <!-- Dialog content can read its snippets while the close transition is still mounted. -->
  {@const title = overlay?.kind === "date" ? "Go to date"
    : overlay?.kind === "filters" ? "Calendars"
      : overlay?.kind === "details" ? model.overlayEvent?.title
        : overlay?.kind === "overflow" ? `Events on ${overlay.date}` : overlay?.kind === "editor" && overlay.editor.id ? "Edit event" : "New event"}
  <Dialog open {onOpenChange} modal={overlay?.kind !== "details" || state.compact || state.options.presentation === "dialog"}>
    <DialogContent class="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
      <DialogTitle>{title}</DialogTitle>
      {#if overlay?.kind === "date"}
        <Calendar
          value={state.date} locale={model.locale} min={state.options.minDate} max={state.options.maxDate}
          onValueChange={(date, details) => {
            if (typeof date === "string" && state.api.setDate(date, { reason: "date-select", event: details.event }).accepted) close()
          }}
        />
      {/if}
      {#if overlay?.kind === "filters"}<div class="grid gap-2 text-sm">
        {#each state.options.calendars ?? [] as choice (choice.id)}<label class="flex items-center gap-2">
          <input type="checkbox" checked={state.visibleCalendarIds === null || state.visibleCalendarIds.includes(choice.id)}
            onchange={(event) => state.api.toggleCalendar(choice.id, { reason: "filter-change", event })} />
          {choice.label}
        </label>{/each}
      </div>{/if}
      {#if overlay?.kind === "overflow"}<EventCalendarOverflow class="grid max-h-72 gap-1.5 overflow-y-auto">
        {#each model.overlayCards as item (item.key)}<ScheduleCard {item} {state} />{/each}
      </EventCalendarOverflow>{/if}
      {#if overlay?.kind === "details"}<ScheduleDetails {state} {model} />{/if}
      {#if overlay?.kind === "editor"}
        {#key overlay.editor.id ?? "new"}<ScheduleEditor {state} draft={overlay.editor.draft} {editorFields} />{/key}
      {/if}
    </DialogContent>
  </Dialog>
{/if}
