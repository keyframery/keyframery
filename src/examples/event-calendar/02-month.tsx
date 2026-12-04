// Month
// An editorial calendar by month. A day with more events than fit shows how many more.
import { EventCalendar } from "@/components/ui/event-calendar"
import { editorialOptions } from "./fixtures"

export default function EditorialMonth() {
  return <EventCalendar {...editorialOptions} />
}
