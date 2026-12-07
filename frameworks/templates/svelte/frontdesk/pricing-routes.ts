import Checkout from "./checkout.svelte"
import Pricing from "./pricing.svelte"
import { page, type RouteDef } from "./router.svelte"

export const pricingRoutes: RouteDef[] = [
  { pattern: "/pricing", title: "Pricing", render: page(Pricing) },
  { pattern: "/checkout", title: "Checkout", permission: "billing:write", render: page(Checkout) },
]
