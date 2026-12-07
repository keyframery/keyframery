<script lang="ts">
  /* On a phone the question takes the details' place in the same sheet; Cancel brings the details back. */
  import type { EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import CalendarRemoveBody from "./calendar-remove-body.svelte"

  let { state: calendar, model }: { state: EventCalendarState; model: ReturnType<typeof calendarModel> } = $props()
  const id = $props.id()
  const ids = { title: id + "-title", time: id + "-time" }
  let keys: HTMLDivElement | null = $state(null)
  $effect(() => {
    const frame = requestAnimationFrame(() => keys?.querySelector<HTMLElement>("button")?.focus())
    return () => cancelAnimationFrame(frame)
  })
  function cancel() {
    const sheet = keys?.closest<HTMLElement>('[data-slot="popover-content"]')
    calendar.api.cancelRemove()
    requestAnimationFrame(() => sheet?.querySelector<HTMLElement>("[data-calendar-more-actions]")?.focus())
  }
</script>

<div role="alertdialog" aria-modal="true" aria-labelledby={ids.title} aria-describedby={ids.time} data-ec-swap="">
  <CalendarRemoveBody state={calendar} {model} sheet={ids} onCancel={cancel} bind:keys />
</div>
