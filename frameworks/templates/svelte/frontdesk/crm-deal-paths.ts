import type { Company, Deal, Member } from "./data"

export const dealsPath = "/crm/deals"
export const dealPath = (id: string) => `${dealsPath}/${encodeURIComponent(id)}`
export type DealRow = Deal & { company?: Company; owner?: Member }
