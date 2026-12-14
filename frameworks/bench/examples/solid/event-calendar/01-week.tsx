import { EventCalendar } from "@/components/keyframery/event-calendar"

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

export default function ClinicWeek() {
  return <EventCalendar {...clinicOptions} />
}
