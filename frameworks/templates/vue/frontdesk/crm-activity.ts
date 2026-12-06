import { CalendarDays, NotebookPen, Phone } from "@lucide/vue"

import type { Translate } from "./crm-strings"
import type { Activity } from "./data"
import type { Message } from "./i18n"
import type { State } from "./store"

const path = "/crm/activities"
export const activityTypes = {
  call: { label: "Call", icon: Phone },
  meeting: { label: "Meeting", icon: CalendarDays },
  note: { label: "Note", icon: NotebookPen },
} satisfies Record<Activity["type"], { label: Message; icon: typeof Phone }>
export const kindsIn = (t: Translate) => Object.entries(activityTypes).map(([value, { label }]) => ({ value, label: t(label) }))
export const urlFor = (id: string) => `${path}/${encodeURIComponent(id)}`
export const recordUrl = (kind: "companies" | "contacts" | "deals", id: string) => `/crm/${kind}/${encodeURIComponent(id)}`

export function contextFor(state: Pick<State, "deals" | "contacts" | "companies" | "team">, activity: Activity) {
  const deal = state.deals.find((row) => row.id === activity.dealId)
  const contact = state.contacts.find((row) => row.id === activity.contactId)
  const company = state.companies.find((row) => row.id === (activity.companyId ?? deal?.companyId ?? contact?.companyId))
  const owner = state.team.find((row) => row.id === activity.ownerId)
  return { deal, contact, company, owner }
}
