import { h } from "vue"

import FaqPage from "./help/FaqPage.vue"
import type { RouteDef } from "./router"

export const faqRoutes: RouteDef[] = [{ pattern: "/faq", title: "FAQ", render: () => h(FaqPage) }]
