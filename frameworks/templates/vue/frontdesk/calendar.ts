import { h } from "vue"

import { isTimeZone } from "@/components/keyframery/core/event-calendar-date-core"
import type { CalendarEvent } from "@/components/keyframery/event-calendar"

import CalendarPage from "./calendar/CalendarPage.vue"
import EventPage from "./calendar/EventPage.vue"
import type { Calendar, CalendarEvent as EventRecord } from "./data"
import { useLanguage } from "./i18n"
import type { RouteDef } from "./router"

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
  return (key: keyof typeof calendarStrings) => language.value === "en" ? key : calendarStrings[key][language.value === "es" ? 0 : 1]
}

export function calendarZone(zone: string) {
  return isTimeZone(zone) ? zone : "UTC"
}

export function asCalendarEvent(event: EventRecord, people: Map<string, string>): CalendarEvent {
  const fields = {
    id: event.id, title: event.title, calendarId: event.calendarId, location: event.location,
    description: event.description, guests: event.attendeeIds.map((id) => ({ id, label: people.get(id) ?? id })),
  }
  return event.allDay
    ? { ...fields, allDay: true, start: event.start.slice(0, 10), end: event.end.slice(0, 10) }
    : { ...fields, allDay: false, start: event.start, end: event.end }
}

/* The calendar's card palette follows categories. Frontdesk uses one color per calendar,
   so set the same card variables without adding a second calendar choice to the editor. */
export function eventColorStyles(calendars: Calendar[], events: readonly CalendarEvent[]) {
  return calendars.map(({ id, color }) => {
    if (!/^var\(--chart-[1-5]\)$/.test(color)) return ""
    const keys = events.filter((event) => event.calendarId === id && /^[\w-]+$/.test(event.id))
      .map((event) => `[data-slot="event-calendar-event"][data-event-id="${event.id}"]`)
    if (!keys.length) return ""
    return `[data-fd-schedule] :is(${keys.join(",")}) {
      --ec-color: ${color};
      --ec-fill: color-mix(in oklab, var(--event-calendar-surface,var(--background)), var(--ec-color) var(--ec-mix));
    }`
  }).join("\n")
}

const calendarCrumb = { label: "Calendar", to: "/calendar" }
export const calendarRoutes: RouteDef[] = [
  { pattern: "/calendar", title: "Calendar", permission: "calendar:read", render: () => h(CalendarPage) },
  { pattern: "/calendar/calendars/:id", title: "Calendar", permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Calendar" }],
    render: ({ params }) => h(CalendarPage, { key: params.id, calendarId: params.id }) },
  { pattern: "/calendar/:id", title: "Event", permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Event" }],
    render: ({ params }) => h(EventPage, { id: params.id }) },
]
