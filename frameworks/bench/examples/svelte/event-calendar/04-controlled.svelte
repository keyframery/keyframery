<script lang="ts">
// Controlled
// Keep the events in your own state and save each change. A change shows as pending while it saves, and one that fails rolls back and offers a retry.
  import { onDestroy } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { EventCalendar, type CalendarEvent, type EventStatus, type Mutation } from "$lib/components/keyframery/event-calendar"
  import { clinicEvents, clinicOptions } from "./fixtures"

  function applyRecord(events: readonly CalendarEvent[], id: string, record: CalendarEvent | undefined) {
    if (!record) return events.filter((event) => event.id !== id)
    if (events.some((event) => event.id === id)) return events.map((event) => event.id === id ? record : event)
    return [...events, record]
  }

  let events = $state.raw<readonly CalendarEvent[]>(clinicEvents)
  let eventStatuses = $state.raw<Record<string, EventStatus>>({})
  let failures = $state.raw<Record<string, Mutation>>({})
  let busy = $state(false)
  const saves = new Map<string, ReturnType<typeof setTimeout>>()
  let rangeRequest: ReturnType<typeof setTimeout> | undefined

  onDestroy(() => {
    for (const timer of saves.values()) clearTimeout(timer)
    saves.clear()
    clearTimeout(rangeRequest)
  })

  function persist(mutation: Mutation, retry = false) {
    const { id } = mutation
    if (saves.has(id)) return false
    const before = "before" in mutation ? mutation.before : undefined
    const after = "after" in mutation ? mutation.after : undefined
    events = applyRecord(events, id, after)
    eventStatuses = { ...eventStatuses, [id]: { status: "pending" } }
    failures = Object.fromEntries(Object.entries(failures).filter(([key]) => key !== id))
    const timer = setTimeout(() => {
      if (saves.get(id) !== timer) return
      saves.delete(id)
      if (retry) {
        eventStatuses = Object.fromEntries(Object.entries(eventStatuses).filter(([key]) => key !== id))
        return
      }
      events = applyRecord(events, id, before)
      eventStatuses = { ...eventStatuses, [id]: { status: "failed", message: "The last change could not be saved." } }
      failures = { ...failures, [id]: mutation }
    }, 500)
    saves.set(id, timer)
    return true
  }

  function loadRange() {
    clearTimeout(rangeRequest)
    busy = true
    rangeRequest = setTimeout(() => busy = false, 350)
  }
</script>

<div class="grid w-full gap-3">
  <EventCalendar {...clinicOptions} defaultEvents={undefined} label="Clinic schedule with saving" {events} {eventStatuses} {busy}
    canEditEvent={(_, event) => !event || !saves.has(event.id)}
    onEventsChange={(_, details) => { if (!persist(details.mutation)) details.cancel() }}
    onVisibleRangeChange={loadRange} />
  <div class="grid gap-2" aria-live="polite">
    {#each Object.values(failures) as mutation (mutation.id)}
      {@const title = "after" in mutation ? mutation.after.title : mutation.before.title}
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <p class="text-sm">Couldn’t save {title}. The previous schedule was restored.</p>
        <Button type="button" variant="outline" onclick={() => persist(mutation, true)}>Retry save</Button>
      </div>
    {/each}
  </div>
</div>
