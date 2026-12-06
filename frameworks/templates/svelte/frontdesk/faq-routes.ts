import FaqPage from "./faq.svelte"
import { page, type RouteDef } from "./router.svelte"

export const faqRoutes: RouteDef[] = [{ pattern: "/faq", title: "FAQ", render: page(FaqPage) }]
