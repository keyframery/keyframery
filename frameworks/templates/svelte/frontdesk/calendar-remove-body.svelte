<script lang="ts">
  /* The confirmation text and controls shared by the sheet and the anchored dialog. */
  import { css } from "@ui-sdk/core"
  import type { EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { AlertDialogDescription, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { useCalendarCopy } from "./calendar-copy"
  import { calendarOverlayTime } from "./calendar-overlay-time"

  let { state, model, sheet, onCancel, keys = $bindable(null) }: {
    state: EventCalendarState; model: ReturnType<typeof calendarModel>; sheet?: { title: string; time: string }
    onCancel: () => void
    /** The row of keys: Cancel is its first button. */
    keys?: HTMLDivElement | null
  } = $props()
  const copy = useCalendarCopy()
  const overlay = $derived(state.overlay?.kind === "remove" ? state.overlay : null)
  const time = $derived(overlay ? calendarOverlayTime(overlay.event, state.timeZone, model.locale, state.options.hourCycle, copy) : "")
</script>

{#if overlay}
  {#if sheet}
    <h2 id={sheet.title} class="text-[14px] leading-5 font-semibold tracking-tight break-words">{copy("Delete “{title}”?", { title: overlay.event.title })}</h2>
    <p id={sheet.time} class="mt-1 text-[12.5px] leading-[1.35] text-muted-foreground tabular-nums" dir="auto">{time}</p>
  {:else}
    <AlertDialogTitle class="text-[14px] leading-5 break-words">{copy("Delete “{title}”?", { title: overlay.event.title })}</AlertDialogTitle>
    <AlertDialogDescription class="mt-1 text-[12.5px] leading-[1.35] tabular-nums" dir="auto">{time}</AlertDialogDescription>
  {/if}
  {#if state.error}<p role="alert" class="mt-3 text-[12.5px] text-destructive">{copy(state.error)}</p>{/if}
  <div bind:this={keys} class="mt-4 flex justify-end gap-2">
    <Button type="button" size="md" onclick={onCancel}>{copy("Cancel")}</Button>
    <Button type="button" variant="primary" size="md" data-agent-confirm={copy("Remove {title}, {time}?", { title: overlay.event.title, time })}
      style={css({ "--button-face": "var(--destructive)", "--button-ink": "white" })}
      onclick={(click: MouseEvent) => state.api.confirmRemove({ reason: "remove-confirm", event: click })}>{copy("Delete event")}</Button>
  </div>
{/if}
