import { EventCalendar } from "@/components/keyframery/event-calendar"

const editorialOptions = {
  label: "Editorial calendar", defaultView: "month", defaultDate: "2026-12-10",
  defaultEvents: Array.from({ length: 6 }, (_, index) => ({
    id: String(index), title: "Proof " + (index + 1), allDay: true as const,
    start: "2026-12-10", end: "2026-12-11",
  })),
} as const

export default function EditorialMonth() {
  return <EventCalendar {...editorialOptions} />
}
