import BlogPage from "./blog.svelte"
import PostEditorPage from "./blog-editor.svelte"
import PostPage from "./blog-post.svelte"
import { blogPath, postPath } from "./blog-kit"
import { page, type RouteDef } from "./router.svelte"

export const blogRoutes: RouteDef[] = [
  { pattern: blogPath, title: "Blog", permission: "blog:read", render: page(BlogPage) },
  {
    pattern: `${blogPath}/new`, title: "Create post", permission: "blog:write",
    crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Create post" }],
    render: page(PostEditorPage, () => ({}), () => "new"),
  },
  {
    pattern: `${blogPath}/:id/edit`, title: "Edit post", permission: "blog:write",
    crumbs: ({ params }) => [{ label: "Blog", to: blogPath }, { label: "Post", to: postPath(params.id) }, { label: "Edit post" }],
    render: page(PostEditorPage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
  {
    pattern: `${blogPath}/:id`, title: "Post", permission: "blog:read",
    crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Post" }],
    render: page(PostPage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
