import { EventCalendar, type CalendarEvent } from "@/components/keyframery/event-calendar"

const events: CalendarEvent[] = [
  {
    id: "proofs", title: "Review cover proofs", allDay: false,
    start: "2026-12-03T15:00:00Z", end: "2026-12-03T16:00:00Z",
  },
]

export default function Usage() {
  return <EventCalendar label="Studio schedule" defaultDate="2026-12-03" locale="en-GB" timeZone="UTC"
    defaultEvents={events} availableViews={["week", "day", "month", "agenda"]} />
}
