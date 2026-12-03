import { EventCalendar } from "@/components/ui/event-calendar"
import { clinicOptions, denseEvents } from "./fixtures"

export default function DenseWeek() {
  return <EventCalendar {...clinicOptions} label="Outpatient appointments" defaultEvents={denseEvents}
    defaultSelectedEventId={null} timeEventLimit={4} />
}
