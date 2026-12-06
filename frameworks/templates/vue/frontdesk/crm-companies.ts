import { h } from "vue"

import { companyPath } from "./crm-company"
import type { RouteDef } from "./router"
import CompaniesPage from "./crm/CompaniesPage.vue"
import CompanyPage from "./crm/CompanyPage.vue"

export const crmCompaniesRoutes: RouteDef[] = [
  { pattern: companyPath, title: "Companies", permission: "crm:read", render: () => h(CompaniesPage) },
  {
    pattern: companyPath + "/:id", title: "Company", permission: "crm:read",
    crumbs: () => [{ label: "Companies", to: companyPath }, { label: "Company" }],
    render: ({ params }) => h(CompanyPage, { key: params.id, id: params.id }),
  },
]
