import LeadDetail from "./crm-lead-detail.svelte"
import { leadPath } from "./crm-lead-fields"
import LeadsPage from "./crm-leads.svelte"
import { page, type RouteDef } from "./router.svelte"

export const crmLeadsRoutes: RouteDef[] = [
  { pattern: leadPath, title: "Leads", permission: "crm:read", render: page(LeadsPage) },
  {
    pattern: `${leadPath}/:id`, title: "Lead", permission: "crm:read",
    crumbs: () => [{ label: "Leads", to: leadPath }, { label: "Lead" }],
    render: page(LeadDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
