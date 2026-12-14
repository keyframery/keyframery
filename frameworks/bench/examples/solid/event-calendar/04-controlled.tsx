import { createSignal, onCleanup } from "solid-js"
import { Button } from "@/components/keyframery/button"
import { EventCalendar, type CalendarEvent, type EventStatus, type Mutation } from "@/components/keyframery/event-calendar"

const clinicDate = "2026-12-03"
const followUpId = "visit-rao-1203"
const clinicEvents = [
  { id: followUpId, title: "Dr. Rao follow-up", allDay: false, start: "2026-12-03T20:00:00Z", end: "2026-12-03T21:00:00Z" },
  { id: "review", title: "Review clinic", allDay: false, start: "2026-12-04T14:00:00Z", end: "2026-12-04T15:30:00Z" },
] as const
const clinicOptions = {
  label: "Clinic schedule", defaultDate: clinicDate, defaultView: "week",
  timeZone: "America/New_York", initialScrollTime: "09:00", defaultEvents: clinicEvents,
} as const

function applyRecord(events: readonly CalendarEvent[], id: string, record: CalendarEvent | undefined) {
  if (!record) return events.filter((event) => event.id !== id)
  if (events.some((event) => event.id === id)) return events.map((event) => event.id === id ? record : event)
  return [...events, record]
}

export default function ControlledCalendar() {
  const [events, setEvents] = createSignal<readonly CalendarEvent[]>(clinicEvents)
  const [eventStatuses, setStatuses] = createSignal<Record<string, EventStatus>>({})
  const [failures, setFailures] = createSignal<Record<string, Mutation>>({})
  const [busy, setBusy] = createSignal(false)
  const saves = new Map<string, ReturnType<typeof setTimeout>>()
  let rangeRequest: ReturnType<typeof setTimeout> | undefined

  onCleanup(() => {
    for (const timer of saves.values()) clearTimeout(timer)
    clearTimeout(rangeRequest)
  })

  function persist(mutation: Mutation, retry = false) {
    const { id } = mutation
    if (saves.has(id)) return false
    const before = "before" in mutation ? mutation.before : undefined
    const after = "after" in mutation ? mutation.after : undefined
    setEvents((current) => applyRecord(current, id, after))
    setStatuses((current) => ({ ...current, [id]: { status: "pending" } }))
    setFailures((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)))

    // Model an offline first write. Other IDs can save while this write is pending.
    const timer = setTimeout(() => {
      if (saves.get(id) !== timer) return
      saves.delete(id)
      if (retry) {
        setStatuses((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)))
        return
      }
      setEvents((current) => applyRecord(current, id, before))
      setStatuses((current) => ({ ...current, [id]: { status: "failed", message: "The last change could not be saved." } }))
      setFailures((current) => ({ ...current, [id]: mutation }))
    }, 500)
    saves.set(id, timer)
    return true
  }

  return <div class="grid w-full gap-3">
    <EventCalendar {...clinicOptions} label="Clinic schedule with saving" events={events()}
      eventStatuses={eventStatuses()} busy={busy()}
      canEditEvent={(_, event) => !event || !saves.has(event.id)}
      onEventsChange={(_, details) => { if (!persist(details.mutation)) details.cancel() }}
      onVisibleRangeChange={() => {
        clearTimeout(rangeRequest)
        setBusy(true)
        rangeRequest = setTimeout(() => setBusy(false), 350)
      }} />
    <div class="grid gap-2" aria-live="polite">
      {Object.values(failures()).map((mutation) => {
        const title = "after" in mutation ? mutation.after.title : mutation.before.title
        return <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
          <p class="text-sm">Couldn’t save {title}. The previous schedule was restored.</p>
          <Button type="button" onClick={() => persist(mutation, true)}>Retry save</Button>
        </div>
      })}
    </div>
  </div>
}
