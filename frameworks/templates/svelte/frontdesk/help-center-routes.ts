import HelpArticlePage from "./help-article.svelte"
import HelpCenterPage from "./help-center.svelte"
import { page, type RouteDef } from "./router.svelte"

export const helpCenterRoutes: RouteDef[] = [
  { pattern: "/help-center", title: "Help center", render: page(HelpCenterPage) },
  {
    pattern: "/help-center/:id", title: "Article",
    crumbs: () => [{ label: "Help center", to: "/help-center" }, { label: "Article" }],
    render: page(HelpArticlePage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
