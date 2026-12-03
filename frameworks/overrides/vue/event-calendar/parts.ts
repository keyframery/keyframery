import { createParts } from "@ui-sdk/vue/primitive"

import { eventCalendar } from "@/components/keyframery/core/event-calendar-core"

export const parts = createParts(eventCalendar, {
  root: "section", toolbar: "div", heading: "div", previous: "button", next: "button",
  today: "button", "date-trigger": "button", "view-trigger": "div", "filters-trigger": "button", create: "button",
  viewport: "div", "day-strip": "div", "day-button": "button", "time-rail": "div", grid: "div", row: "div",
  "column-header": "div", cell: "div", "date-button": "button", event: "button", "resize-start": "span",
  "resize-end": "span", more: "button", now: "div", preview: "div", agenda: "div", "agenda-group": "section",
  "agenda-list": "ul", "agenda-item": "li", details: "div", overflow: "div", editor: "div", empty: "p", status: "div",
})
