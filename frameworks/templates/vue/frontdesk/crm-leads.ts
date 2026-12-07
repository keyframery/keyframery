import { h } from "vue"

import { leadPath } from "./crm-lead"
import type { RouteDef } from "./router"
import LeadsPage from "./crm/LeadsPage.vue"
import LeadPage from "./crm/LeadPage.vue"

export const crmLeadsRoutes: RouteDef[] = [
  { pattern: leadPath, title: "Leads", permission: "crm:read", render: () => h(LeadsPage) },
  {
    pattern: leadPath + "/:id", title: "Lead", permission: "crm:read",
    crumbs: () => [{ label: "Leads", to: leadPath }, { label: "Lead" }],
    render: ({ params }) => h(LeadPage, { key: params.id, id: params.id }),
  },
]
