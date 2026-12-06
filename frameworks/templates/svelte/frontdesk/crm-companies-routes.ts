import CompaniesPage, { companiesPath } from "./crm-companies.svelte"
import CompanyDetailPage from "./crm-company-detail.svelte"
import { page, type RouteDef } from "./router.svelte"

export const crmCompaniesRoutes: RouteDef[] = [
  { pattern: companiesPath, title: "Companies", permission: "crm:read", render: page(CompaniesPage) },
  {
    pattern: `${companiesPath}/:id`, title: "Company", permission: "crm:read",
    crumbs: () => [{ label: "Companies", to: companiesPath }, { label: "Company" }],
    render: page(CompanyDetailPage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
