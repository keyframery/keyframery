import { h } from "vue"

import type { Task } from "./data"
import type { RouteDef, Router } from "./router"
import TaskPage from "./tasks/TaskPage.vue"
import TasksPage from "./tasks/TasksPage.vue"
import TodoPage from "./tasks/TodoPage.vue"

export const priorities = { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" } as const
export const boardPath = (id: string) => `/tasks/boards/${encodeURIComponent(id)}`

export function detailPath(task: Task, origin: string) {
  return `/tasks/${encodeURIComponent(task.id)}?${new URLSearchParams({ from: origin })}`
}

export function currentAddress(router: Router) {
  return router.path + (router.query.size ? `?${router.query}` : "")
}

export const tasksRoutes: RouteDef[] = [
  { pattern: "/tasks", title: "Tasks", permission: "tasks:read", render: () => h(TasksPage) },
  { pattern: "/tasks/todo", title: "Todo", permission: "tasks:read", render: () => h(TodoPage) },
  { pattern: "/tasks/boards/:id", title: "Board", permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Board" }], render: ({ params }) => h(TasksPage, { key: params.id, boardId: params.id }) },
  { pattern: "/tasks/:id", title: "Task", permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Task" }], render: ({ params, query }) => h(TaskPage, { id: params.id, from: query.get("from") }) },
]
