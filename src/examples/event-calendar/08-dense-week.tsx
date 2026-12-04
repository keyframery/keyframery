// Dense week
// A busy week. Overlapping appointments share the hour side by side, and an hour with more than four shows how many more.
import { EventCalendar } from "@/components/ui/event-calendar"
import { clinicOptions, denseEvents } from "./fixtures"

export default function DenseWeek() {
  return <EventCalendar {...clinicOptions} label="Outpatient appointments" defaultEvents={denseEvents}
    defaultSelectedEventId={null} timeEventLimit={4} />
}
