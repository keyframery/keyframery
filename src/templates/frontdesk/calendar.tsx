"use client"

import { placeholder, records } from "./placeholder"

export const calendarRoutes = [
  ...records("/calendar", "Calendar", "Event", "calendar:read"),
  placeholder("/calendar/calendars/:id", "Calendar", { permission: "calendar:read" }),
]
