import { entryLabel, type CalendarEvent, type EventCalendarOptions, type RemoveScope } from "@/components/keyframery/core/event-calendar-core"
import { civilAt, formatRange, parseInstant } from "@/components/keyframery/core/event-calendar-date-core"

type HourCycle = EventCalendarOptions["hourCycle"]

/* A range may wrap at its dash, never inside "12:00 PM". */
export function keepTimesWhole(range: string) {
  return range.split(/\s*([–-])\s*/).map((part) => part === "–" || part === "-" ? " " + part + " " : part.replace(/\s/g, " ")).join("")
}

/* "Thu, 9:30 – 10:30 AM", or the dates of an all-day event. */
export function when(event: CalendarEvent, zone: string, locale: string, hourCycle: HourCycle) {
  if (!event.allDay) return formatRange(parseInstant(event.start), parseInstant(event.end), zone, locale, hourCycle, true)
  return entryLabel({ ...event, title: "" }, zone, locale, hourCycle).replace(/ · $/, "").replace(/^ · /, "")
}

function addDaysIso(date: string, days: number) {
  const next = new Date(date + "T00:00:00Z")
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

/* "Fri, Dec 4 · 11:30 AM – 12:30 PM", or "Thu, Dec 3 · All day": the day, then the time. */
export function longWhen(event: CalendarEvent, zone: string, locale: string, hourCycle: HourCycle) {
  const day = (date: string) => new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(date + "T12:00:00Z"))
  if (event.allDay) {
    const last = addDaysIso(event.end, -1)
    return (last > event.start ? `${day(event.start)} – ${day(last)}` : day(event.start)) + " · All day"
  }
  const start = parseInstant(event.start)
  const end = parseInstant(event.end)
  const range = formatRange(start, end, zone, locale, hourCycle)
  return civilAt(start, zone) === civilAt(Math.max(start, end - 1), zone) ? `${day(civilAt(start, zone))} · ${range}` : range
}

/* Minutes between two local "YYYY-MM-DDTHH:mm" (or "YYYY-MM-DD") values, read as wall time. */
export function wallMinutes(start: string, end: string) {
  const read = (value: string) => Date.parse((value.length === 10 ? value + "T00:00" : value) + ":00Z")
  return (read(end) - read(start)) / 60_000
}

export const clocks = { h12: 12, h23: 24 } as const

export const scopes: { value: RemoveScope; label: string }[] = [
  { value: "this", label: "This event" }, { value: "following", label: "This and following" }, { value: "all", label: "All events" },
]

export type Rectish = { getBoundingClientRect: () => DOMRect }
export type Place = { x: number; y: number; arrow: number; side: "top" | "bottom" }

/* Where an anchored confirmation sits: under its anchor, end-aligned, above it when there's no room
   below, kept 8px inside the viewport. The arrow points back at the anchor's centre. */
export function anchoredPlace(anchor: Rectish, panel: HTMLElement): Place {
  const box = anchor.getBoundingClientRect()
  const width = panel.offsetWidth
  const height = panel.offsetHeight
  const view = { width: document.documentElement.clientWidth, height: window.innerHeight }
  const rtl = getComputedStyle(panel).direction === "rtl"
  const below = box.bottom + 10 + height <= view.height - 8 || box.top - 10 - height < 8
  const ideal = rtl ? box.left : box.right - width
  const x = Math.min(Math.max(8, ideal), view.width - width - 8)
  const y = below ? box.bottom + 10 : box.top - 10 - height
  const arrow = Math.min(Math.max(14, box.left + box.width / 2 - x), width - 14)
  return { x, y, arrow, side: below ? "bottom" : "top" }
}

/* Points a popover at an event's card, read on every check, so it follows the grid as it scrolls. */
export function eventAnchor(frame: () => HTMLElement | null | undefined, id: () => string | undefined): Rectish {
  return {
    getBoundingClientRect: () => {
      const host = frame()
      const card = Array.from(host?.querySelectorAll<HTMLElement>('[data-slot="event-calendar-event"]') ?? [])
        .find((element) => element.dataset.eventId === id())
      return card?.getBoundingClientRect() ?? host?.getBoundingClientRect() ?? new DOMRect()
    },
  }
}

/* An element from a template ref: the element itself, or a component's root element. */
export function elementOf(value: unknown): HTMLElement | null {
  if (value instanceof HTMLElement) return value
  const element = (value as { $el?: unknown } | null | undefined)?.$el
  return element instanceof HTMLElement ? element : null
}
