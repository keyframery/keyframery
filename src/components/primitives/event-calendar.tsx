"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { eventCalendar } from "@/components/core/event-calendar"

export type * from "@/components/core/event-calendar"

const parts = createParts(eventCalendar, {
  root: "section", toolbar: "div", heading: "div", previous: "button", next: "button",
  today: "button", "date-trigger": "button", "view-trigger": "div", "filters-trigger": "button", create: "button",
  viewport: "div", "day-strip": "div", "day-button": "button", "time-rail": "div", grid: "div", row: "div",
  "column-header": "div", cell: "div", "date-button": "button", event: "button", "resize-start": "span",
  "resize-end": "span", more: "button", now: "div", preview: "div", agenda: "div", "agenda-group": "section",
  "agenda-list": "ul", "agenda-item": "li", details: "div", overflow: "div", editor: "div", empty: "p", status: "div",
})

export const {
  Root: EventCalendarRoot, Toolbar: EventCalendarToolbar, Heading: EventCalendarHeading,
  Previous: EventCalendarPrevious, Next: EventCalendarNext, Today: EventCalendarToday,
  DateTrigger: EventCalendarDateTrigger, ViewTrigger: EventCalendarViewTrigger, FiltersTrigger: EventCalendarFiltersTrigger,
  Create: EventCalendarCreate, Viewport: EventCalendarViewport, DayStrip: EventCalendarDayStrip,
  DayButton: EventCalendarDayButton, TimeRail: EventCalendarTimeRail, Grid: EventCalendarGrid, Row: EventCalendarRow,
  ColumnHeader: EventCalendarColumnHeader, Cell: EventCalendarCell, DateButton: EventCalendarDateButton,
  Event: EventCalendarEvent, ResizeStart: EventCalendarResizeStart, ResizeEnd: EventCalendarResizeEnd,
  More: EventCalendarMore, Now: EventCalendarNow, Preview: EventCalendarPreview, Agenda: EventCalendarAgenda,
  AgendaGroup: EventCalendarAgendaGroup, AgendaList: EventCalendarAgendaList, AgendaItem: EventCalendarAgendaItem,
  Details: EventCalendarDetails, Overflow: EventCalendarOverflow, Editor: EventCalendarEditor,
  Empty: EventCalendarEmpty, Status: EventCalendarStatus,
} = parts

export const eventCalendarPress = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:z-20 transition-[background-color,box-shadow,scale] duration-[calc(130ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none active:scale-[calc(1-0.025*var(--kf-flourish,1))]"

export const eventCalendarMotion = `
@keyframes kf-event-period {
  from { opacity: 0; translate: var(--event-calendar-direction-rtl,var(--event-calendar-direction,0px)) 0; filter: blur(calc(6px * var(--kf-flourish,1))); }
}
@keyframes kf-event-view {
  from { opacity: 0; translate: 0 calc(4px + 4px * var(--kf-flourish,1)); filter: blur(calc(3px * var(--kf-flourish,1))); }
}
[data-slot="event-calendar"] [data-period-motion="forward"] {
  --event-calendar-direction: calc(8px + 20px * var(--kf-flourish,1));
}
[data-slot="event-calendar"] [data-period-motion="backward"] {
  --event-calendar-direction: calc(-8px - 20px * var(--kf-flourish,1));
}
[data-slot="event-calendar"] [data-period-motion]:dir(rtl) { --event-calendar-direction-rtl: calc(-1 * var(--event-calendar-direction,0px)); }
[data-slot="event-calendar"] :is([data-period-motion="forward"], [data-period-motion="backward"]) {
  animation: kf-event-period calc(460ms * var(--kf-speed,1)) var(--ease-spring) both;
}
[data-slot="event-calendar"] [data-period-motion="view"] {
  animation: kf-event-view calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
/* Picking an event up: it rises to its lifted scale and shadow, calm in Subtle, with a little overshoot in Springy. */
@keyframes kf-event-lift {
  from { scale: 1; box-shadow: 0 0 0 0 transparent; }
}
[data-slot="event-calendar-event"][data-drag-preview] {
  animation: kf-event-lift calc(180ms * var(--kf-speed,1)) var(--ease-spring) both;
}
/* Removing: the card collapses where it stood and fades; the cards beside it glide into the room it
   leaves. Undo plays the same collapse in reverse. Subtle keeps only the fade and the glide. */
@keyframes kf-event-leave {
  to { opacity: 0; scale: calc(1 - 0.06 * var(--kf-flourish,1)) calc(1 - 0.35 * var(--kf-flourish,1)); filter: blur(calc(2px * var(--kf-flourish,1))); }
}
@keyframes kf-event-enter {
  from { opacity: 0; scale: calc(1 - 0.06 * var(--kf-flourish,1)) calc(1 - 0.35 * var(--kf-flourish,1)); filter: blur(calc(2px * var(--kf-flourish,1))); }
}
[data-slot="event-calendar-leaving"] {
  pointer-events: none; transform-origin: 50% 0;
  animation: kf-event-leave calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot="event-calendar-event"][data-entering] {
  transform-origin: 50% 0;
  animation: kf-event-enter calc(320ms * var(--kf-speed,1)) var(--ease-spring) both;
}
/* On a phone the delete question and the details trade places inside one sheet. */
[data-ec-swap] {
  animation: kf-event-view calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot="event-calendar"][data-settling] [data-slot="event-calendar-event"] {
  transition-property: inset-inline-start, width, top, height, opacity, background-color;
  transition-duration: calc(320ms * var(--kf-speed,1));
  transition-timing-function: var(--ease-house);
}
@media (prefers-reduced-motion: reduce) {
  [data-slot="event-calendar"] [data-period-motion],
  [data-slot="event-calendar-event"][data-drag-preview],
  [data-slot="event-calendar-event"][data-entering],
  [data-slot="event-calendar-leaving"],
  [data-ec-swap] { animation: none; }
  /* On a phone the delete question and the details trade places inside one sheet. */
[data-ec-swap] {
  animation: kf-event-view calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot="event-calendar"][data-settling] [data-slot="event-calendar-event"] { transition: none; }
}
`
