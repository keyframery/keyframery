import FrontPage from "./front-pages.svelte"
import { page, type RouteDef } from "./router.svelte"

export const frontPagesRoutes: RouteDef[] = [
  { pattern: "/front", title: "Larkspur", layout: "bare", render: page(FrontPage, () => ({ view: "landing" as const })) },
  { pattern: "/front/pricing", title: "Pricing", layout: "bare", render: page(FrontPage, () => ({ view: "pricing" as const })) },
  { pattern: "/front/help-center", title: "Help center", layout: "bare", render: page(FrontPage, () => ({ view: "help" as const })) },
  { pattern: "/front/help-center/:id", title: "Article", layout: "bare", render: page(FrontPage, ({ params }) => ({ view: "article" as const, id: params.id }), ({ params }) => params.id) },
  { pattern: "/front/checkout", title: "Checkout", layout: "bare", render: page(FrontPage, () => ({ view: "checkout" as const })) },
]
