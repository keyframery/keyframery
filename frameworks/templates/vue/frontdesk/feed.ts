import { h } from "vue"

import type { RouteDef } from "./router"
import { feedPath } from "./feed/feed-model"
import FeedEntryPage from "./feed/FeedEntryPage.vue"
import FeedPage from "./feed/FeedPage.vue"

export { feedPath }

export const feedRoutes: RouteDef[] = [
  { pattern: feedPath, title: "Feed", permission: "team:read", render: () => h(FeedPage) },
  {
    pattern: `${feedPath}/:id`, title: "Feed entry", permission: "team:read",
    crumbs: () => [{ label: "Feed", to: feedPath }, { label: "Feed entry" }],
    render: ({ params }) => h(FeedEntryPage, { key: params.id, id: params.id }),
  },
]
