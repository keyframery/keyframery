// Controlled
// Keep the events in your own state and save each change. A change shows as pending while it saves, and one that fails rolls back and offers a retry.
"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { EventCalendar, type CalendarEvent, type EventStatus, type Mutation } from "@/components/ui/event-calendar"
import { clinicEvents, clinicOptions } from "./fixtures"

function applyRecord(events: readonly CalendarEvent[], id: string, record: CalendarEvent | undefined) {
  if (!record) return events.filter((event) => event.id !== id)
  if (events.some((event) => event.id === id)) return events.map((event) => event.id === id ? record : event)
  return [...events, record]
}

export default function ControlledCalendar() {
  const [events, setEvents] = React.useState<readonly CalendarEvent[]>(clinicEvents)
  const [eventStatuses, setStatuses] = React.useState<Record<string, EventStatus>>({})
  const [failures, setFailures] = React.useState<Record<string, Mutation>>({})
  const [busy, setBusy] = React.useState(false)
  const saves = React.useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const rangeRequest = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  React.useEffect(() => {
    const active = saves.current
    return () => {
      for (const timer of active.values()) clearTimeout(timer)
      active.clear()
      clearTimeout(rangeRequest.current)
    }
  }, [])

  function persist(mutation: Mutation, retry = false) {
    const { id } = mutation
    if (saves.current.has(id)) return false
    const before = "before" in mutation ? mutation.before : undefined
    const after = "after" in mutation ? mutation.after : undefined
    setEvents((current) => applyRecord(current, id, after))
    setStatuses((current) => ({ ...current, [id]: { status: "pending" } }))
    setFailures((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)))

    // Model an offline first write. Other IDs can save while this write is pending.
    const timer = setTimeout(() => {
      if (saves.current.get(id) !== timer) return
      saves.current.delete(id)
      if (retry) {
        setStatuses((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)))
        return
      }
      setEvents((current) => applyRecord(current, id, before))
      setStatuses((current) => ({ ...current, [id]: { status: "failed", message: "The last change could not be saved." } }))
      setFailures((current) => ({ ...current, [id]: mutation }))
    }, 500)
    saves.current.set(id, timer)
    return true
  }

  return <div className="grid w-full gap-3">
    <EventCalendar {...clinicOptions} label="Clinic schedule with saving" events={events}
      eventStatuses={eventStatuses} busy={busy}
      canEditEvent={(_, event) => !event || !saves.current.has(event.id)}
      onEventsChange={(_, details) => { if (!persist(details.mutation)) details.cancel() }}
      onVisibleRangeChange={() => {
        clearTimeout(rangeRequest.current)
        setBusy(true)
        rangeRequest.current = setTimeout(() => setBusy(false), 350)
      }} />
    <div className="grid gap-2" aria-live="polite">
      {Object.values(failures).map((mutation) => {
        const title = "after" in mutation ? mutation.after.title : mutation.before.title
        return <div key={mutation.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
          <p className="text-sm">Couldn’t save {title}. The previous schedule was restored.</p>
          <Button type="button" onClick={() => persist(mutation, true)}>Retry save</Button>
        </div>
      })}
    </div>
  </div>
}
