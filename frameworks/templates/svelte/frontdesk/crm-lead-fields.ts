import type { Lead } from "./data"
import type { Message } from "./i18n"

export const leadPath = "/crm/leads"
export const leadUrl = (id: string) => `${leadPath}/${encodeURIComponent(id)}`
export const leadStatuses = {
  new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", unqualified: "Unqualified",
} as const satisfies Record<Lead["status"], Message>
export const leadSources = {
  website: "Website", referral: "Referral", outbound: "Outbound", event: "Event",
} as const satisfies Record<Lead["source"], Message>
