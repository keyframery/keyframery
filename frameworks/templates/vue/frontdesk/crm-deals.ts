import { h } from "vue"

import { dealsPath } from "./crm-deal-stage"
import type { RouteDef } from "./router"
import DealDetail from "./crm/DealDetail.vue"
import DealsPage from "./crm/DealsPage.vue"

export const crmDealsRoutes: RouteDef[] = [
  { pattern: dealsPath, title: "Deals", permission: "crm:read", render: () => h(DealsPage) },
  {
    pattern: dealsPath + "/:id", title: "Deal", permission: "crm:read",
    crumbs: () => [{ label: "Deals", to: dealsPath }, { label: "Deal" }],
    render: ({ params }) => h(DealDetail, { key: params.id, id: params.id }),
  },
]
