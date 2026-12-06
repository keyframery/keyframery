import { h } from "vue"

import type { Member, Project, Task } from "./data"
import { type RouteDef } from "./router"
import ProjectDetailPage from "./projects/ProjectDetailPage.vue"
import ProjectsPage from "./projects/ProjectsPage.vue"

export type ProjectRow = { project: Project; lead: Member | undefined; tasks: Task[] }

export const projectsRoutes: RouteDef[] = [
  { pattern: "/projects", title: "Projects", permission: "projects:read", render: () => h(ProjectsPage) },
  {
    pattern: "/projects/:id", title: "Project", permission: "projects:read",
    crumbs: () => [{ label: "Projects", to: "/projects" }, { label: "Project" }],
    render: ({ params }) => h(ProjectDetailPage, { key: params.id, id: params.id }),
  },
]
