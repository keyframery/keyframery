<script lang="ts">
  /* The question, the day and time, the series choice and the two keys, shared by every place that asks. */
  import { css } from "@ui-sdk/core"
  import type { EventCalendarState, RemoveScope } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { AlertDialogDescription, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Radio, RadioGroup } from "$lib/components/keyframery/radio"
  import { longWhen, scopes } from "./format"

  let { state, model, sheet, onCancel, keys = $bindable(null) }: {
    state: EventCalendarState; model: ReturnType<typeof calendarModel>; sheet?: { title: string; time: string }
    onCancel: () => void
    /** The row of keys: Cancel is its first button. */
    keys?: HTMLDivElement | null
  } = $props()
  const overlay = $derived(state.overlay?.kind === "remove" ? state.overlay : null)
  const time = $derived(overlay ? longWhen(overlay.event, state.timeZone, model.locale, state.options.hourCycle) : "")
</script>

{#if overlay}
  {#if sheet}
    <h2 id={sheet.title} class="text-[14px] leading-5 font-semibold tracking-tight break-words">Delete “{overlay.event.title}”?</h2>
    <p id={sheet.time} class="mt-1 text-[12.5px] leading-[1.35] text-muted-foreground tabular-nums" dir="auto">{time}</p>
  {:else}
    <AlertDialogTitle class="text-[14px] leading-5 break-words">Delete “{overlay.event.title}”?</AlertDialogTitle>
    <AlertDialogDescription class="mt-1 text-[12.5px] leading-[1.35] tabular-nums" dir="auto">{time}</AlertDialogDescription>
  {/if}
  {#if overlay.event.occurrence}<RadioGroup aria-label="Which events to delete" value={overlay.scope}
    onValueChange={(scope: unknown) => state.api.setRemoveScope(scope as RemoveScope)} class="mt-3 grid gap-1.5">
    {#each scopes as scope (scope.value)}<label class="flex cursor-pointer items-center gap-2.5 text-[13px] leading-5">
      <Radio value={scope.value} />{scope.label}
    </label>{/each}
  </RadioGroup>{/if}
  {#if state.error}<p role="alert" class="mt-3 text-[12.5px] text-destructive">{state.error}</p>{/if}
  <div bind:this={keys} class="mt-4 flex justify-end gap-2">
    <Button type="button" size="md" onclick={onCancel}>Cancel</Button>
    <Button type="button" variant="primary" size="md" data-agent-confirm={`Remove ${overlay.event.title}, ${time}?`}
      style={css({ "--button-face": "var(--destructive)", "--button-ink": "white" })}
      onclick={(click: MouseEvent) => state.api.confirmRemove({ reason: "remove-confirm", event: click })}>Delete event</Button>
  </div>
{/if}
