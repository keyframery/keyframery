import Projects from "./projects.svelte"
import ProjectDetail from "./projects-detail.svelte"
import { page, type RouteDef } from "./router.svelte"

export const projectsRoutes: RouteDef[] = [
  { pattern: "/projects", title: "Projects", permission: "projects:read", render: page(Projects) },
  {
    pattern: "/projects/:id", title: "Project", permission: "projects:read",
    crumbs: () => [{ label: "Projects", to: "/projects" }, { label: "Project" }],
    render: page(ProjectDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
