import { EventCalendar } from "@/components/ui/event-calendar"
import { editorialOptions } from "./fixtures"

export default function EditorialMonth() {
  return <EventCalendar {...editorialOptions} />
}
