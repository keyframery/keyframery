import { h } from "vue"

import CheckoutPage from "./pricing/CheckoutPage.vue"
import type { RouteDef } from "./router"

export const checkoutRoutes: RouteDef[] = [
  { pattern: "/checkout", title: "Checkout", permission: "billing:write", render: () => h(CheckoutPage) },
]
