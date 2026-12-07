import type { Company } from "./data"
import type { Message } from "./i18n"

export const companyStatuses = {
  customer: "Customer", prospect: "Prospect", former: "Former",
} as const satisfies Record<Company["status"], Message>

export const companyPath = "/crm/companies"
export const companyUrl = (id: string) => companyPath + "/" + encodeURIComponent(id)
