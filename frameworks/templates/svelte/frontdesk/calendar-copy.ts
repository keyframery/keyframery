import { isTimeZone } from "$lib/components/keyframery/core/event-calendar-date-core"
import type { CalendarEvent } from "$lib/components/keyframery/event-calendar"

import type { CalendarEvent as EventRecord } from "./data"
import { useLanguage } from "./i18n"

const calendarStrings = {
  "Schedule clinic calls and team events.": ["Programa llamadas con clínicas y eventos del equipo.", "جدول مكالمات العيادات وفعاليات الفريق."],
  "Calendars": ["Calendarios", "التقاويم"],
  "All calendars": ["Todos los calendarios", "جميع التقاويم"],
  "more": ["más", "أخرى"],
  "Open day view for {date}, {count} more event": ["Abrir la vista del {date}, {count} evento más", "عرض يوم {date}، فعالية أخرى ({count})"],
  "Open day view for {date}, {count} more events": ["Abrir la vista del {date}, {count} eventos más", "عرض يوم {date}، فعاليات أخرى ({count})"],
  "Upcoming": ["Próximos eventos", "الفعاليات القادمة"],
  "No upcoming events.": ["No hay próximos eventos.", "لا توجد فعاليات قادمة."],
  "Show in calendar": ["Ver en el calendario", "عرض في التقويم"],
  "Details": ["Detalles", "التفاصيل"],
  "All day": ["Todo el día", "طوال اليوم"],
  "Attendees": ["Asistentes", "الحاضرون"],
  "No attendees.": ["No hay asistentes.", "لا يوجد حاضرون."],
} as const

export function useCalendarCopy() {
  const language = useLanguage()
  return (key: keyof typeof calendarStrings) => {
    const locale = language()
    return locale === "en" ? key : calendarStrings[key][locale === "es" ? 0 : 1]
  }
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
