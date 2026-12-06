"use client"

import { isISODate } from "@ui-sdk/core/date"
import { CalendarDays, Clock3, MapPin, UsersRound } from "lucide-react"
import * as React from "react"

import { civilAt, isTimeZone } from "@/components/core/event-calendar-date"
import { eventCivilRange } from "@/components/core/event-calendar-layout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EventCalendar, type CalendarEvent, type CalendarChange, type View } from "@/components/ui/event-calendar"

import { iso, NOW, type Calendar, type CalendarEvent as EventRecord } from "./data"
import { ErrorPage } from "./errors"
import { count, fill, localeForLanguage } from "./format"
import { useLanguage, useT } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, me, useStore } from "./store"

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

function useCalendarCopy() {
  const language = useLanguage()
  return (key: keyof typeof calendarStrings) => language === "en" ? key : calendarStrings[key][language === "es" ? 0 : 1]
}

const views: readonly View[] = ["month", "week", "day", "agenda"]

function calendarZone(zone: string) {
  return isTimeZone(zone) ? zone : "UTC"
}

function asCalendarEvent(event: EventRecord, people: Map<string, string>): CalendarEvent {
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
function eventColorStyles(calendars: Calendar[], events: readonly CalendarEvent[]) {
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

/* The bundled editor also renders fields that have no matching Frontdesk record fields. */
const calendarEditorStyles = `
body:has([data-fd-schedule]) [data-slot="event-calendar-editor"]
  :is(div:has(> [aria-label="Category"]), label:has(> input[name="url"])) { display: none }
body:has([data-fd-schedule]) [data-slot="event-calendar-editor"]
  div:has(> [aria-label="Calendar"]) { grid-column: 1 / -1 }
`

const monthStyles = `
[data-fd-schedule] [data-view="month"] {
  [data-slot="event-calendar-cell"]:has(> [aria-current="date"]) {
    background: color-mix(in oklab, var(--ec-accent) 8%, var(--card));
  }
  [data-slot="event-calendar-row"]:not([data-grid-header]) {
    min-height: 5.875rem;
  }
  [data-slot="event-calendar-event"] {
    display: block;
    top: calc(1.75rem + var(--ec-card-lane) * 1.3rem);
    height: 1.15rem;
    padding-inline: 0.42rem 0.25rem;
    border-inline-start: 2px solid var(--ec-c);
    background: var(--ec-fill);
  }
  [data-slot="event-calendar-event"][aria-pressed="true"] {
    background: var(--ec-c);
  }
  [data-slot="event-calendar-event"] > :is([aria-hidden], [dir="auto"]) {
    display: none;
  }
  [data-slot="event-calendar-event"] > span:last-child {
    position: static;
    width: auto;
    height: auto;
    margin: 0;
    clip: auto;
    clip-path: none;
    line-height: 1.15rem;
  }
}
@container (max-width: 660px) {
  [data-fd-schedule] [data-view="month"] [data-slot="event-calendar-event"] {
    padding-inline: 0.2rem 0.1rem;
  }
  [data-fd-schedule] [data-view="month"] [data-slot="event-calendar-event"] > span:last-child {
    font-size: 10px;
  }
}
`

function CalendarPage({ calendarId, query }: { calendarId?: string; query: URLSearchParams }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const copy = useCalendarCopy()
  const language = useLanguage()
  const calendar = state.calendars.find((item) => item.id === calendarId)
  const calendars = calendar ? [calendar] : state.calendars
  const zone = calendarZone(state.settings.timezone)
  const date = query.get("date") ?? ""
  const view = views.find((item) => item === query.get("view")) ?? "month"
  const anchor = isISODate(date) ? date : civilAt(NOW, zone)
  const [calendarFilter, setCalendarFilter] = React.useState<readonly string[] | null>()
  const visibleCalendarIds = calendarFilter !== undefined ? calendarFilter : calendar ? null : calendars.filter((item) => item.visible).map((item) => item.id)
  const calendarRegion = React.useRef<HTMLDivElement>(null)
  const focusDay = React.useRef(false)
  React.useLayoutEffect(() => {
    if (view !== "day" || !focusDay.current) return
    focusDay.current = false
    const frame = requestAnimationFrame(() => {
      calendarRegion.current?.querySelector<HTMLElement>('[data-view="day"] [role="gridcell"][tabindex="0"]')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [anchor, view])
  const member = me(state)
  const people = React.useMemo(() => new Map(state.team.map(({ id, name }) => [id, name])), [state.team])
  const events = React.useMemo(() => state.events
    .filter((item) => !calendarId || item.calendarId === calendarId)
    .map((item) => asCalendarEvent(item, people)), [calendarId, people, state.events])
  const removed = React.useRef<EventRecord>(undefined)
  const calendarChoices = calendars.map(({ id, name, color }) => ({ id, label: name, color }))
  const upcoming = events.filter((item) => Date.parse(item.end) > NOW)
    .sort((left, right) => Date.parse(left.start) - Date.parse(right.start)).slice(0, 3)
  const when = new Intl.DateTimeFormat(localeForLanguage(language), { month: "short", day: "numeric", timeZone: zone })
  const time = new Intl.DateTimeFormat(localeForLanguage(language), { timeStyle: "short", timeZone: zone })
  const allDayDate = new Intl.DateTimeFormat(localeForLanguage(language), { month: "short", day: "numeric", timeZone: "UTC" })
  const dayLabel = new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "long", timeZone: "UTC" })

  const monthOverflow = {
    open(day: string) {
      focusDay.current = true
      router.setQuery({ date: day, view: "day" }, { replace: false })
    },
    format(total: number, day: string) {
      const amount = count(total, language)
      const label = fill(copy(total === 1 ? "Open day view for {date}, {count} more event" : "Open day view for {date}, {count} more events"), {
        date: `\u2068${dayLabel.format(new Date(day))}\u2069`, count: `\u2068${amount}\u2069`,
      })
      return { count: `+${amount}`, more: copy("more"), label }
    },
  }

  function saveEvent(_: readonly CalendarEvent[], details: CalendarChange) {
    const { mutation } = details
    try {
      if (mutation.kind === "remove") {
        const before = state.events.find((event) => event.id === mutation.id)
        actions.deleteEvent(mutation.id)
        removed.current = before
        return
      }
      const { id, after } = mutation
      const calendarId = after.calendarId || calendars[0]?.id
      if (!calendarId || !calendars.some((item) => item.id === calendarId)) throw new Error("Choose a calendar.")
      if ((mutation.kind === "move" || mutation.kind === "resize") && after.allDay === mutation.before.allDay) {
        actions.moveEvent(id, after.start, after.end, calendarId)
        return
      }
      const changes = {
        title: after.title, start: after.start, end: after.end, allDay: after.allDay,
        description: after.description ?? "", location: after.location, calendarId,
      }
      if (mutation.kind === "create") {
        const restored = removed.current?.id === id ? removed.current : undefined
        actions.createEvent({ createdBy: member?.id ?? "", attendeeIds: member ? [member.id] : [], ...restored, ...changes, id })
        if (restored) removed.current = undefined
      } else {
        actions.updateEvent(id, changes)
      }
    } catch {
      details.cancel()
    }
  }

  if (calendarId && !calendar) return <ErrorPage code="404" />
  return (
    <div className={pageStack}>
      <PageHeader title={calendar ? <bdi>{calendar.name}</bdi> : t("Calendar")}
        description={calendar ? undefined : copy("Schedule clinic calls and team events.")}
        back={calendar ? { to: "/calendar", label: t("Calendar") } : undefined} />
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_12.5rem]">
        <Card className="min-w-0 [--card-padding:0.875rem] sm:[--card-padding:1rem]">
          <CardContent ref={calendarRegion} className="min-w-0 pt-0" data-fd-schedule="">
            <style>{calendarEditorStyles + monthStyles + eventColorStyles(calendars, events)}</style>
            <EventCalendar
              key={`${calendarId ?? "all"}/${anchor}/${view}`}
              events={events} calendars={calendarChoices} onEventsChange={saveEvent}
              visibleCalendarIds={visibleCalendarIds} onVisibleCalendarIdsChange={setCalendarFilter}
              defaultDate={anchor} defaultView={view} initialNow={iso(NOW)} availableViews={views} fixedWeeks={false}
              monthEventLimit={2} monthOverflow={monthOverflow}
              locale={localeForLanguage(language)} timeZone={zone} initialScrollTime="08:00"
              density={state.appearance.density} editable={can(state, "calendar:write") && calendars.length > 0}
              getEventId={() => `event-${crypto.randomUUID()}`}
              className="rounded-lg [--event-calendar-accent:var(--fd-swatch,var(--primary))] [--event-calendar-surface:var(--card)] dark:[--event-calendar-accent:var(--fd-accent,var(--primary))]"
            />
          </CardContent>
        </Card>
        <aside className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-1" aria-label={copy("Calendars")}>
          <Card className="[--card-gap:0.625rem] [--card-padding:0.875rem]">
            <CardHeader><CardTitle render={<h2 />}>{copy("Calendars")}</CardTitle></CardHeader>
            <CardContent>
              <nav aria-label={copy("Calendars")} className="flex flex-col gap-0.5">
                {[{ id: "", name: copy("All calendars"), color: "" }, ...state.calendars].map((item) => {
                  const active = (calendarId ?? "") === item.id
                  const to = item.id ? `/calendar/calendars/${item.id}` : "/calendar"
                  return <Button key={item.id} variant={active ? "default" : "ghost"} size="sm"
                    className={active ? "justify-start" : "justify-start bg-none! shadow-none! dark:bg-none! dark:shadow-none!"}
                    render={<a {...linkProps(router, to)} aria-current={active ? "page" : undefined} />}>
                    <span className="grid size-4 shrink-0 place-items-center">
                      {item.color ? <span aria-hidden className="size-2 rounded-full" style={{ background: item.color }} />
                        : <CalendarDays {...icon} />}
                    </span>
                    <bdi className="truncate">{item.name}</bdi>
                  </Button>
                })}
              </nav>
            </CardContent>
          </Card>
          <Card className="[--card-gap:0.375rem] [--card-padding:0.875rem]">
            <CardHeader><CardTitle render={<h2 />}>{copy("Upcoming")}</CardTitle></CardHeader>
            <CardContent>
              {upcoming.length ? <ul className="divide-y divide-border">
                {upcoming.map((item) => <li key={item.id} className="grid min-w-0 py-2 first:pt-1 last:pb-0">
                  <InlineLink to={`/calendar/${item.id}`} className="block w-fit max-w-full whitespace-normal text-start">
                    <bdi>{item.title}</bdi>
                  </InlineLink>
                  <span className="text-xs text-muted-foreground" dir="auto">
                    {item.allDay ? allDayDate.format(new Date(item.start)) : `${when.format(new Date(item.start))}, ${time.format(new Date(item.start))}`}
                  </span>
                </li>)}
              </ul> : <p className="text-xs text-muted-foreground">{copy("No upcoming events.")}</p>}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function EventPage({ id }: { id: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const copy = useCalendarCopy()
  const language = useLanguage()
  const event = state.events.find((item) => item.id === id)
  if (!event) return <ErrorPage code="404" />
  const calendar = state.calendars.find((item) => item.id === event.calendarId)
  const zone = calendarZone(state.settings.timezone)
  const record = asCalendarEvent(event, new Map())
  const date = eventCivilRange(record, zone).start
  const attendees = state.team.filter((person) => event.attendeeIds.includes(person.id))
  const dateFormat = new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "full", timeZone: event.allDay ? "UTC" : zone })
  const dateTime = new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "medium", timeStyle: "short", timeZone: zone })
  const eventStart = new Date(event.start)
  const eventEnd = new Date(Date.parse(event.end) - (event.allDay ? 1 : 0))
  const dateLabel = event.allDay ? dateFormat.formatRange(eventStart, eventEnd) : dateTime.formatRange(eventStart, eventEnd)
  const schedule = `/calendar?view=day&date=${date}`
  return (
    <div className={pageStack}>
      <PageHeader title={<bdi>{event.title}</bdi>} back={{ to: "/calendar", label: t("Calendar") }}
        actions={<Button render={<a {...linkProps(router, schedule)} />}><CalendarDays {...icon} />{copy("Show in calendar")}</Button>} />
      <div className="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.52fr)]">
        <Card>
          <CardHeader><CardTitle render={<h2 />}>{copy("Details")}</CardTitle></CardHeader>
          <CardContent className="grid min-w-0 gap-4 text-[13px]">
            <div className="flex items-start gap-2.5">
              <Clock3 {...icon} className="mt-0.5 shrink-0 text-muted-foreground" />
              <div className="grid gap-0.5">
                <span className="font-medium" dir="auto">{dateLabel}</span>
                <span className="text-xs text-muted-foreground" dir="auto">{event.allDay ? copy("All day") : zone.replaceAll("_", " ")}</span>
              </div>
            </div>
            {calendar && <div className="flex items-center gap-2.5">
              <CalendarDays {...icon} className="shrink-0 text-muted-foreground" />
              <InlineLink to={`/calendar/calendars/${calendar.id}`}><CalendarName calendar={calendar} /></InlineLink>
            </div>}
            {event.location && <div className="flex items-start gap-2.5">
              <MapPin {...icon} className="mt-0.5 shrink-0 text-muted-foreground" /><bdi>{event.location}</bdi>
            </div>}
            {event.description && <p className="wrap-anywhere whitespace-pre-wrap border-t border-border pt-4 text-muted-foreground" dir="auto">{event.description}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle render={<h2 />} className="flex items-center gap-2">
            <UsersRound {...icon} className="text-muted-foreground" />{copy("Attendees")}
          </CardTitle></CardHeader>
          <CardContent>
            {attendees.length > 0 ? <ul className="grid gap-3">
              {attendees.map((person) => <li key={person.id} className="flex min-w-0 items-center gap-2.5">
                <PersonAvatar person={person} />
                <div className="grid min-w-0">
                  <bdi className="truncate text-[13px] font-medium">{person.name}</bdi>
                  <bdi className="truncate text-xs text-muted-foreground">{person.title}</bdi>
                </div>
              </li>)}
            </ul> : <p className="text-[13px] text-muted-foreground">{copy("No attendees.")}</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function CalendarName({ calendar }: { calendar: Calendar }) {
  return <Badge variant="secondary" className="gap-1.5">
    <span aria-hidden className="size-1.5 rounded-full" style={{ background: calendar.color }} /><bdi>{calendar.name}</bdi>
  </Badge>
}

const calendarCrumb = { label: "Calendar", to: "/calendar" }
export const calendarRoutes: RouteDef[] = [
  { pattern: "/calendar", title: "Calendar", permission: "calendar:read", render: ({ query }) => <CalendarPage query={query} /> },
  { pattern: "/calendar/calendars/:id", title: "Calendar", permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Calendar" }],
    render: ({ params, query }) => <CalendarPage key={params.id} calendarId={params.id} query={query} /> },
  { pattern: "/calendar/:id", title: "Event", permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Event" }],
    render: ({ params }) => <EventPage id={params.id} /> },
]
