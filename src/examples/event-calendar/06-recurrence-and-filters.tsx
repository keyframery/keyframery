// Recurrence and filters
// A weekly series in the agenda, filtered by clinician. Editing a series asks your app what to do, here with a dialog.
"use client"

import * as React from "react"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { EventCalendar, type CalendarEvent } from "@/components/ui/event-calendar"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "@/components/ui/select"
import { clinicOptions } from "./fixtures"

const occurrences: CalendarEvent[] = ["2026-11-26", "2026-12-03", "2026-12-10"].map((day, index) => {
  const originalStart = day + "T14:30:00Z"
  return {
    id: `rounds-${day}`, title: "Weekly care rounds", allDay: false, categoryId: "team",
    calendarId: "patient-care", guests: [{ id: "rao", label: "Dr. Anika Rao" }],
    start: index === 1 ? day + "T15:30:00Z" : originalStart,
    end: index === 1 ? day + "T16:15:00Z" : day + "T15:15:00Z",
    occurrence: { seriesId: "care-rounds", recurrenceId: day, originalStart },
  }
})
occurrences.push({
  id: "service-window", title: "Examination equipment service", allDay: false, categoryId: "review", calendarId: "clinic-operations",
  start: "2026-12-03T16:45:00Z", end: "2026-12-03T18:00:00Z", guests: [{ id: "shah", label: "Dr. Lila Shah" }],
})

const clinicians = [{ value: "all", label: "All clinicians" }, { value: "rao", label: "Dr. Anika Rao" }, { value: "shah", label: "Dr. Lila Shah" }]

export default function RecurrenceAndFilters() {
  const [assignee, setAssignee] = React.useState("")
  const [series, setSeries] = React.useState<CalendarEvent | null>(null)
  const filter = React.useCallback((event: CalendarEvent) => !assignee || Boolean(event.guests?.some((guest) => guest.id === assignee)), [assignee])
  return <div className="grid w-full gap-3">
    <div className="flex w-fit items-center gap-3 text-sm">
      <span id="clinician">Clinician</span>
      <Select<string> value={assignee || "all"} items={clinicians} onValueChange={(value) => setAssignee(!value || value === "all" ? "" : value)}>
        <SelectTrigger aria-labelledby="clinician" className="w-44"><SelectValue /></SelectTrigger>
        <SelectContent>{clinicians.map((person) => <SelectItem key={person.value} value={person.value}><SelectItemText>{person.label}</SelectItemText><SelectItemIndicator /></SelectItem>)}</SelectContent>
      </Select>
    </div>
    <EventCalendar {...clinicOptions} label="Care team schedule" defaultView="agenda" defaultDate="2026-11-26" agendaDays={15}
      defaultEvents={occurrences} defaultSelectedEventId={null} eventFilter={filter}
      canEditEvent={(_, event) => event?.id !== "rounds-2026-11-26"}
      onEditSeriesRequest={(event) => setSeries(event)}
      editorFields={(draft) => draft.guests?.length ? <p className="text-xs text-muted-foreground">Clinician · {draft.guests.map(({ label }) => label).join(", ")}</p> : null} />
    <Dialog open={series !== null} onOpenChange={(open) => { if (!open) setSeries(null) }}>
      <DialogContent>
        <DialogTitle>Weekly care rounds</DialogTitle>
        <p className="text-sm text-muted-foreground">Every Thursday with Dr. Anika Rao. Series settings are managed by the clinic scheduler.</p>
        <DialogClose>Done</DialogClose>
      </DialogContent>
    </Dialog>
  </div>
}
