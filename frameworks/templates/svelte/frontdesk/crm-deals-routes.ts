import DealDetail from "./crm-deal-detail.svelte"
import { dealsPath } from "./crm-deal-paths"
import DealsPage from "./crm-deals.svelte"
import { page, type RouteDef } from "./router.svelte"

export const crmDealsRoutes: RouteDef[] = [
  { pattern: dealsPath, title: "Deals", permission: "crm:read", render: page(DealsPage) },
  {
    pattern: `${dealsPath}/:id`, title: "Deal", permission: "crm:read",
    crumbs: () => [{ label: "Deals", to: dealsPath }, { label: "Deal" }],
    render: page(DealDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
