"use client"

import * as React from "react"
import { createAgent } from "@ui-sdk/react/agent"
import type { CalendarChange, CalendarEvent } from "@/components/ui/event-calendar"

function scheduleFields(event: CalendarEvent) {
  const { id, title, allDay, start, end, calendarId, categoryId, occurrence } = event
  return { id, title, allDay, start, end, calendarId, categoryId, occurrence }
}

type Proof = {
  createAgent: typeof createAgent
  changes: Array<{
    reason: CalendarChange["reason"]
    source: CalendarChange["source"]
    mutation: {
      kind: CalendarChange["mutation"]["kind"]
      id: string
      before?: ReturnType<typeof scheduleFields>
      after?: ReturnType<typeof scheduleFields>
    }
  }>
}

export function useCalendarProof() {
  const proof = React.useRef<Proof | null>(null)
  React.useEffect(() => {
    if (new URLSearchParams(location.search).get("proof") !== "1") return
    const host = window as Window & { __kfCalendarProof?: Proof }
    const next: Proof = { createAgent, changes: [] }
    host.__kfCalendarProof = next
    proof.current = next
    return () => {
      if (host.__kfCalendarProof === next) delete host.__kfCalendarProof
      proof.current = null
    }
  }, [])
  return React.useCallback((_: readonly CalendarEvent[], { reason, source, mutation }: CalendarChange) => {
    if (!proof.current) return
    const { id, kind } = mutation
    const before = "before" in mutation ? scheduleFields(mutation.before) : undefined
    const after = "after" in mutation ? scheduleFields(mutation.after) : undefined
    proof.current.changes.push({ reason, source, mutation: { id, kind, before, after } })
  }, [])
}
