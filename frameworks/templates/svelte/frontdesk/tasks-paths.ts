import type { Task } from "./data"
import type { Router } from "./router.svelte"

export const boardPath = (id: string) => `/tasks/boards/${encodeURIComponent(id)}`

export const taskPath = (task: Task, origin: string) =>
  `/tasks/${encodeURIComponent(task.id)}?${new URLSearchParams({ from: origin })}`

export const taskAddress = ({ path, query }: Router) => path + (query.size ? `?${query}` : "")
