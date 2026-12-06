import CalendarEvent from "./calendar-event.svelte"
import Calendar from "./calendar.svelte"
import { page, type RouteDef } from "./router.svelte"

const calendarCrumb = { label: "Calendar", to: "/calendar" }

export const calendarRoutes: RouteDef[] = [
  { pattern: "/calendar", title: "Calendar", permission: "calendar:read", render: page(Calendar, ({ query }) => ({ query })) },
  { pattern: "/calendar/calendars/:id", title: "Calendar", permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Calendar" }],
    render: page(Calendar, ({ params, query }) => ({ calendarId: params.id, query }), ({ params }) => params.id) },
  { pattern: "/calendar/:id", title: "Event", permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Event" }],
    render: page(CalendarEvent, ({ params }) => ({ id: params.id })) },
]
