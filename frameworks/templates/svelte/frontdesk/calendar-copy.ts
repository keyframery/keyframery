import { isTimeZone } from "$lib/components/keyframery/core/event-calendar-date-core"
import type { CalendarEvent } from "$lib/components/keyframery/event-calendar"

import { calendarText } from "./calendar-strings"
import type { CalendarEvent as EventRecord } from "./data"
import { useLanguage } from "./i18n"

export function useCalendarCopy() {
  const language = useLanguage()
  return (message: string, values?: Readonly<Record<string, string | number>>) => calendarText(language(), message, values)
}

export function calendarZone(zone: string) {
  return isTimeZone(zone) ? zone : "UTC"
}

export const isolateCalendarText = (text: string) => `\u2068${text}\u2069`

export function asCalendarEvent(event: EventRecord, people: ReadonlyMap<string, string>): CalendarEvent {
  const fields = {
    id: event.id, title: event.title, calendarId: event.calendarId, location: event.location,
    description: event.description, guests: event.attendeeIds.map((id) => ({ id, label: people.get(id) ?? id })),
  }
  return event.allDay
    ? { ...fields, allDay: true, start: event.start.slice(0, 10), end: event.end.slice(0, 10) }
    : { ...fields, allDay: false, start: event.start, end: event.end }
}
