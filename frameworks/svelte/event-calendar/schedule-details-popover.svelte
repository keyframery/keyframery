<script lang="ts">
  /* The details float beside the event, on whichever side has room, so the week keeps its width. */
  import type { EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Popover, PopoverContent } from "$lib/components/keyframery/popover"
  import ScheduleDetails from "./schedule-details.svelte"
  import ScheduleSheetRemove from "./schedule-sheet-remove.svelte"
  import { eventAnchor } from "./format"

  let { state: calendar, model, frame }: { state: EventCalendarState; model: ReturnType<typeof calendarModel>; frame: () => HTMLElement | null | undefined } = $props()
  const anchor = eventAnchor(() => frame(), () => model.overlayEvent?.id)
  const asking = $derived(calendar.compact && calendar.overlay?.kind === "remove" && calendar.overlay.from === "details")
  /* The calendar opens the details itself, so it moves focus into them once they show; Escape brings it back. */
  let box: HTMLElement | null = $state(null)
  const shown = $derived(model.overlayEvent?.id)
  $effect(() => {
    void shown
    /* Only once it can take focus: focusing it while it is still placed out of sight drops focus to the page. */
    let frameId = 0, tries = 0
    const attempt = () => {
      const dialog = box?.closest<HTMLElement>('[role="dialog"]')
      if (!dialog || dialog.contains(document.activeElement)) return
      if (dialog.checkVisibility({ visibilityProperty: true })) dialog.focus({ preventScroll: true })
      else if (++tries < 30) frameId = requestAnimationFrame(attempt)
    }
    frameId = requestAnimationFrame(attempt)
    return () => cancelAnimationFrame(frameId)
  })
  /* Focus that drops to the page because a confirmation above closed is not the reader leaving. */
  function onOpenChange(open: boolean, details?: { reason?: string }) {
    if (open) return
    const now = calendar.overlay
    const reason = details?.reason
    const lost = reason === "focus-out" && (!document.activeElement || document.activeElement === document.body)
    if (now?.kind === "remove" && now.from === "details" && calendar.compact) { if (reason !== "focus-out") calendar.api.cancelRemove() }
    else if (now?.kind === "details" && !lost) calendar.api.setOverlay(null)
  }
</script>

<Popover open presentation={calendar.compact ? "sheet" : "popover"} {onOpenChange}>
  <PopoverContent {anchor} side="end" align="start" sideOffset={10} initialFocus="content" class="w-[18.5rem] p-4 data-[presentation=sheet]:px-4">
    {#if asking}
      <ScheduleSheetRemove state={calendar} {model} />
    {:else}
      <div bind:this={box} data-ec-swap={calendar.compact ? "" : undefined}>
        <ScheduleDetails state={calendar} {model} titled onClose={() => calendar.api.setOverlay(null)} inlineRemove={calendar.compact} />
      </div>
    {/if}
  </PopoverContent>
</Popover>
