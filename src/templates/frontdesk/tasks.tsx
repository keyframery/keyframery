"use client"

import { placeholder, records } from "./placeholder"

export const tasksRoutes = [
  placeholder("/tasks/todo", "Todo", { permission: "tasks:read" }),
  placeholder("/tasks/boards/:id", "Board", { permission: "tasks:read" }),
  ...records("/tasks", "Tasks", "Task", "tasks:read"),
]
