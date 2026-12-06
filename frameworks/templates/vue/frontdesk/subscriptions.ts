import { h } from "vue"

import type { RouteDef } from "./router"
import SubscriptionPage from "./billing/SubscriptionPage.vue"
import SubscriptionsPage from "./billing/SubscriptionsPage.vue"
import { listPath } from "./billing/subscription-values"

export const subscriptionsRoutes: RouteDef[] = [
  { pattern: listPath, title: "Subscriptions", permission: "billing:read", render: () => h(SubscriptionsPage) },
  {
    pattern: listPath + "/:id", title: "Subscription", permission: "billing:read",
    crumbs: () => [{ label: "Subscriptions", to: listPath }, { label: "Subscription" }],
    render: ({ params }) => h(SubscriptionPage, { key: params.id, id: params.id }),
  },
]
