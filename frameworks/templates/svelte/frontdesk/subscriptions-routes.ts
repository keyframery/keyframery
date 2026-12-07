import { page, type RouteDef } from "./router.svelte"
import SubscriptionDetail from "./subscription-detail.svelte"
import { subscriptionsPath } from "./subscription-values"
import Subscriptions from "./subscriptions.svelte"

export const subscriptionsRoutes: RouteDef[] = [
  { pattern: subscriptionsPath, title: "Subscriptions", permission: "billing:read", render: page(Subscriptions) },
  {
    pattern: subscriptionsPath + "/:id", title: "Subscription", permission: "billing:read",
    crumbs: () => [{ label: "Subscriptions", to: subscriptionsPath }, { label: "Subscription" }],
    render: page(SubscriptionDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
