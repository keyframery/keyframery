// Week
// A clinic's week by the hour, with all-day events on a shelf above and the time now marked across today.
import { EventCalendar } from "@/components/ui/event-calendar"
import { clinicOptions } from "./fixtures"

export default function ClinicWeek() {
  return <EventCalendar {...clinicOptions} />
}
