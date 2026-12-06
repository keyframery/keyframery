import { feedPath } from "./feed-kit"
import FeedPage from "./feed.svelte"
import { page, type RouteDef } from "./router.svelte"

export const feedRoutes: RouteDef[] = [
  { pattern: feedPath, title: "Feed", permission: "team:read", render: page(FeedPage) },
  {
    pattern: `${feedPath}/:id`, title: "Feed entry", permission: "team:read",
    crumbs: () => [{ label: "Feed", to: feedPath }, { label: "Feed entry" }],
    render: page(FeedPage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
