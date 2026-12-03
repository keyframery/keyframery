import { EventCalendar } from "@/components/ui/event-calendar"
import { clinicOptions } from "./fixtures"

export default function ClinicWeek() {
  return <EventCalendar {...clinicOptions} />
}
