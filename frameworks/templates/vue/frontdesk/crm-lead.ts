import type { Lead } from "./data"
import { useT, type Message } from "./i18n"
import { toaster, useStore } from "./store"

export const leadPath = "/crm/leads"
export const leadUrl = (id: string) => leadPath + "/" + encodeURIComponent(id)
export const qualifiable = new Set<Lead["status"]>(["new", "contacted", "unqualified"])

export const leadStatuses = {
  new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", unqualified: "Unqualified",
} as const satisfies Record<Lead["status"], Message>
export const leadSources = {
  website: "Website", referral: "Referral", outbound: "Outbound", event: "Event",
} as const satisfies Record<Lead["source"], Message>

/** Qualifies a lead through its one store action, with the store's reason when it refuses. */
export function useQualify() {
  const { actions } = useStore()
  const t = useT()
  return (id: string) => {
    try {
      actions.qualifyLead(id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The lead could not be qualified."))
    }
  }
}
