import type { CalendarEvent, EventCalendarOptions } from "$lib/components/keyframery/event-calendar"

export const clinicDate = "2026-12-03"
export const clinicNow = "2026-12-03T18:45:00Z"
export const clinicZone = "America/New_York"
export const followUpId = "visit-rao-1203"

const clinicCalendars = [
  { id: "patient-care", label: "Patient care" },
  { id: "clinic-operations", label: "Clinic operations" },
]
const clinicCategories = [
  { id: "consult", label: "Consultations", color: "#5485c8" },
  { id: "team", label: "Care team", color: "#6889a5" },
  { id: "assessment", label: "Assessments", color: "#c98a3a" },
  { id: "review", label: "Reviews" },
]

function appointment(id: string, day: string, start: string, end: string, title: string, categoryId: string, options: {
  location?: string
  calendarId?: string
  guests?: CalendarEvent["guests"]
  description?: string
} = {}): CalendarEvent {
  return {
    id, allDay: false, title, categoryId,
    calendarId: "patient-care",
    start: `${day}T${start}:00-05:00`,
    end: `${day}T${end}:00-05:00`,
    timeZone: clinicZone,
    ...options,
  }
}

export const clinicEvents: readonly CalendarEvent[] = [
  { id: "vaccination-week", allDay: true, start: "2026-11-30", end: "2026-12-05", title: "Vaccination week", calendarId: "clinic-operations", categoryId: "team" },
  { id: "room-three-service", allDay: true, start: clinicDate, end: "2026-12-04", title: "Room 3 maintenance", calendarId: "clinic-operations", categoryId: "review" },
  appointment("huddle", "2026-11-30", "09:00", "10:00", "Clinic huddle", "team", { calendarId: "clinic-operations" }),
  appointment("new-consults", "2026-11-30", "10:30", "12:00", "New patient consults", "consult", { location: "Rooms 1 and 2" }),
  appointment("results", "2026-11-30", "14:00", "15:00", "Results review", "review"),
  appointment("physio", "2026-11-30", "16:00", "17:15", "Physio clinic", "assessment", { location: "Room 4" }),
  appointment("sport", "2026-12-01", "09:30", "11:00", "Sports assessments", "assessment", { location: "Room 4" }),
  appointment("referrals", "2026-12-01", "12:00", "13:00", "Referral review", "review"),
  appointment("clinic-follow-up", "2026-12-01", "14:30", "16:00", "Follow-up clinic", "consult"),
  appointment("rounds-wed", "2026-12-02", "09:00", "10:00", "Care team rounds", "team"),
  appointment("nutrition", "2026-12-02", "10:15", "11:15", "Nutrition consults", "assessment", { location: "Room 2" }),
  appointment("consultation", "2026-12-02", "13:00", "14:30", "Consultation block", "consult", { location: "Room 1" }),
  appointment("care-plans", "2026-12-02", "15:30", "17:00", "Care plan review", "review"),
  appointment("intake", clinicDate, "09:30", "10:45", "Intake appointments", "consult", { location: "Room 1" }),
  appointment("rounds-thu", clinicDate, "11:15", "12:15", "Care team rounds", "team"),
  appointment(followUpId, clinicDate, "15:00", "16:00", "Dr. Rao follow-up", "consult", {
    location: "Room 2 · East wing", guests: [{ id: "rao", label: "Dr. Anika Rao" }],
  }),
  appointment("intake-review", clinicDate, "15:15", "16:15", "Intake review", "assessment", { location: "Room 1" }),
  appointment("closeout", clinicDate, "16:45", "17:30", "Closeout", "review"),
  appointment("review-clinic", "2026-12-04", "09:00", "10:30", "Review clinic", "consult"),
  appointment("lab-coordination", "2026-12-04", "11:30", "12:30", "Lab coordination", "team"),
  appointment("mobility", "2026-12-04", "14:00", "15:15", "Mobility clinic", "assessment", { location: "Room 3" }),
  appointment("lab-handoff", "2026-12-10", "11:00", "12:00", "Lab handoff", "team", { calendarId: "clinic-operations" }),
  appointment("discharge", "2026-12-10", "12:30", "13:30", "Discharge planning", "consult"),
  appointment("medical-supplies", "2026-12-10", "14:00", "14:30", "Medical stock review", "review"),
]

export const clinicOptions = {
  label: "Clinic schedule", defaultDate: clinicDate, initialNow: clinicNow,
  defaultView: "week", timeZone: clinicZone, locale: "en-US",
  weekStartsOn: 1, initialScrollTime: "09:00",
  presentation: "panel", defaultSelectedEventId: followUpId,
  calendars: clinicCalendars, categories: clinicCategories, defaultEvents: clinicEvents,
  workingHours: ([1, 2, 3, 4, 5] as const).map((weekday) => ({ weekday, start: "09:00", end: "18:00" })),
  backgroundRanges: [
    { id: "room-service", allDay: false, label: "Room 3 unavailable", start: "2026-12-03T17:30:00Z", end: "2026-12-03T18:00:00Z" },
  ],
} satisfies EventCalendarOptions

const editorialDate = "2026-12-10"
const editorialCalendars = [{ id: "magazine", label: "December issue" }]
const editorialCategories = [
  { id: "production", label: "Production", color: "#5485c8" },
  { id: "editorial", label: "Editorial", color: "#6889a5" },
  { id: "operations", label: "Operations", color: "#c98a3a" },
]
const milestones: readonly [string, string, string, string][] = [
  ["Copy desk review", "2026-12-01", "2026-12-04", "editorial"],
  ["Fact-checking", "2026-12-07", "2026-12-10", "editorial"],
  ["Print proofs", "2026-12-11", "2026-12-16", "production"],
  ["Press run", "2026-12-16", "2026-12-19", "operations"],
  ["December issue dispatch", "2026-12-21", "2026-12-24", "production"],
  ["Office closed", "2026-12-24", "2026-12-26", "editorial"],
  ["January commissioning", "2026-12-28", "2026-12-31", "editorial"],
]
const deadlines: readonly [string, string, string, string][] = [
  ["Cover selects", "2026-12-02", "11:00", "production"],
  ["Final captions", "2026-12-04", "10:00", "operations"],
  ["Press check", "2026-12-03", "14:00", "editorial"],
  ["Newsletter copy", "2026-12-06", "12:00", "editorial"],
  ["Writer handoff", "2026-12-07", "11:00", "editorial"],
  ["Photo selects", "2026-12-09", "15:00", "operations"],
  ["Cover approval", editorialDate, "10:00", "production"],
  ["Send to proof", editorialDate, "13:00", "production"],
  ["Binder call", editorialDate, "14:30", "production"],
  ["Contributor notes", editorialDate, "16:00", "editorial"],
  ["Invoice cutoff", editorialDate, "17:00", "operations"],
  ["Proof courier", "2026-12-11", "09:00", "operations"],
  ["Proof sign-off", "2026-12-15", "17:00", "production"],
  ["Issue notes", "2026-12-16", "12:00", "editorial"],
  ["First copies", "2026-12-18", "14:00", "production"],
  ["Subscriber email", "2026-12-21", "10:00", "editorial"],
  ["Stockist calls", "2026-12-23", "13:00", "operations"],
  ["Pitch shortlist", "2026-12-29", "11:00", "editorial"],
  ["Send contracts", "2026-12-31", "12:00", "operations"],
]
const editorialEvents: CalendarEvent[] = [
  ...milestones.map(([title, start, end, categoryId], index): CalendarEvent =>
    ({ id: `milestone-${index}`, title, start, end, allDay: true, categoryId, calendarId: "magazine" })),
  ...deadlines.map(([title, date, time, categoryId], index): CalendarEvent => {
    const start = `${date}T${time}:00Z`
    const end = new Date(Date.parse(start) + 30 * 60_000).toISOString()
    return { id: `deadline-${index}`, title, start, end, allDay: false, categoryId, calendarId: "magazine" }
  }),
]
export const editorialOptions = {
  label: "Editorial calendar", defaultDate: editorialDate, defaultView: "month",
  initialNow: "2026-12-03T13:45:00Z", timeZone: "UTC", locale: "en-GB", weekStartsOn: 1,
  calendars: editorialCalendars, categories: editorialCategories, defaultEvents: editorialEvents,
  fixedWeeks: false, eventLimit: 2,
} satisfies EventCalendarOptions

export const denseEvents = Array.from({ length: 300 }, (_, index): CalendarEvent => {
  const day = index < 80 ? 3 : [0, 1, 2, 4, 5, 6][(index - 80) % 6]
  const first = Date.UTC(2026, 10, 30 + day, 14, index % 19 * 25)
  if (index % 53 === 52) {
    return {
      id: `coverage-${index}`, title: "Extended floor coverage", allDay: true, calendarId: "clinic-operations", categoryId: "team",
      start: new Date(first).toISOString().slice(0, 10),
      end: new Date(first + 2 * 86_400_000).toISOString().slice(0, 10),
    }
  }
  const procedure = ["Intake", "Consultation", "Care review", "Lab appointment", "Follow-up", "Physio"][index % 6]
  return {
    id: `visit-${index}`, title: `${procedure} · Room ${index % 12 + 1}`, allDay: false,
    calendarId: "patient-care", categoryId: ["consult", "assessment", "review"][index % 3],
    start: new Date(first).toISOString(), end: new Date(first + (30 + index % 4 * 15) * 60_000).toISOString(),
  }
})
