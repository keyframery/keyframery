import type { CalendarEvent, EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
import { longWhen } from "$lib/components/keyframery/event-calendar/format"
import type { useCalendarCopy } from "./calendar-copy"

export function calendarOverlayTime(
  event: CalendarEvent,
  zone: string,
  locale: string,
  hourCycle: EventCalendarState["options"]["hourCycle"],
  copy: ReturnType<typeof useCalendarCopy>,
) {
  const time = longWhen(event, zone, locale, hourCycle)
  return event.allDay ? copy("{date} · All day", { date: time.replace(/ · All day$/, "") }) : time
}
