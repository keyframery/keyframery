import { h } from "vue"

import FrontFrame from "./front/FrontFrame.vue"
import FrontLandingPage from "./front/FrontLandingPage.vue"
import HelpArticlePage from "./help/HelpArticlePage.vue"
import HelpCenterPage from "./help/HelpCenterPage.vue"
import CheckoutPage from "./pricing/CheckoutPage.vue"
import PricingPage from "./pricing/PricingPage.vue"
import type { RouteDef } from "./router"

export const frontPagesRoutes: RouteDef[] = [
  { pattern: "/front", title: "Larkspur", layout: "bare", render: () => h(FrontFrame, () => h(FrontLandingPage)) },
  { pattern: "/front/pricing", title: "Pricing", layout: "bare", render: () => h(FrontFrame, () => h(PricingPage, { publicPage: true })) },
  { pattern: "/front/help-center", title: "Help center", layout: "bare", render: () => h(FrontFrame, () => h(HelpCenterPage, { publicPage: true })) },
  { pattern: "/front/help-center/:id", title: "Article", layout: "bare", render: ({ params }) => h(FrontFrame, () => h(HelpArticlePage, { publicPage: true, key: params.id, id: params.id })) },
  { pattern: "/front/checkout", title: "Checkout", layout: "bare", render: () => h(FrontFrame, () => h(CheckoutPage, { publicPage: true })) },
]
