import { page, type RouteDef } from "./router.svelte"
import Tasks from "./tasks.svelte"

const crumb = { label: "Tasks", to: "/tasks" }

export const tasksRoutes: RouteDef[] = [
  { pattern: "/tasks", title: "Tasks", permission: "tasks:read", render: page(Tasks, ({ query }) => ({ linkedTaskId: query.get("task") ?? undefined })) },
  { pattern: "/tasks/todo", title: "Todo", permission: "tasks:read", render: page(Tasks, () => ({ todo: true })) },
  { pattern: "/tasks/boards/:id", title: "Board", permission: "tasks:read", crumbs: () => [crumb, { label: "Board" }], render: page(Tasks, ({ params }) => ({ boardId: params.id }), ({ params }) => params.id) },
  { pattern: "/tasks/:id", title: "Task", permission: "tasks:read", crumbs: () => [crumb, { label: "Task" }], render: page(Tasks, ({ params, query }) => ({ taskId: params.id, from: query.get("from") })) },
]
