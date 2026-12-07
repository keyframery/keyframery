import { h } from "vue"

import HelpArticlePage from "./help/HelpArticlePage.vue"
import HelpCenterPage from "./help/HelpCenterPage.vue"
import type { RouteDef } from "./router"

export const helpCenterRoutes: RouteDef[] = [
  { pattern: "/help-center", title: "Help center", render: () => h(HelpCenterPage) },
  {
    pattern: "/help-center/:id", title: "Article",
    crumbs: () => [{ label: "Help center", to: "/help-center" }, { label: "Article" }],
    render: ({ params }) => h(HelpArticlePage, { key: params.id, id: params.id }),
  },
]
