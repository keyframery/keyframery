import { h } from "vue"

import type { RouteDef } from "./router"
import BlogPage from "./blog/BlogPage.vue"
import PostEditorPage from "./blog/PostEditorPage.vue"
import PostPage from "./blog/PostPage.vue"
import { blogPath, postPath } from "./blog/post-data"

export const blogRoutes: RouteDef[] = [
  { pattern: blogPath, title: "Blog", permission: "blog:read", render: () => h(BlogPage) },
  { pattern: `${blogPath}/new`, title: "Create post", permission: "blog:write",
    crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Create post" }],
    render: () => h(PostEditorPage, { key: "new" }) },
  { pattern: `${blogPath}/:id/edit`, title: "Edit post", permission: "blog:write",
    crumbs: ({ params }) => [{ label: "Blog", to: blogPath }, { label: "Post", to: postPath(params.id) }, { label: "Edit post" }],
    render: ({ params }) => h(PostEditorPage, { key: params.id, id: params.id }) },
  { pattern: `${blogPath}/:id`, title: "Post", permission: "blog:read",
    crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Post" }],
    render: ({ params }) => h(PostPage, { key: params.id, id: params.id }) },
]
