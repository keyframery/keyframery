import { h } from "vue"

import PricingPage from "./pricing/PricingPage.vue"
import type { RouteDef } from "./router"

export const pricingRoutes: RouteDef[] = [{ pattern: "/pricing", title: "Pricing", render: () => h(PricingPage) }]
