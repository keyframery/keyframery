import { CheckCircle2, File, ListChecks, MessageSquare, Plus } from "@lucide/vue"

import type { Project, Task, WorkspaceFile } from "./data"
import type { useProjectsT } from "./projects-strings"

export const sections = [
  { id: "overview", title: "Overview" },
  { id: "tasks", title: "Tasks", permission: "tasks:read" },
  { id: "files", title: "Files", permission: "files:read" },
  { id: "team", title: "Team", permission: "team:read" },
  { id: "activity", title: "Activity" },
] as const

export const taskStatuses = { backlog: "Backlog", todo: "To do", "in-progress": "In progress", review: "In review", done: "Done" } as const

export function projectActivity(project: Project, tasks: Task[], files: WorkspaceFile[], t: ReturnType<typeof useProjectsT>) {
  const projectEntry = { id: project.id, at: project.createdAt, label: t("Project created"), text: project.name, glyph: Plus }
  return [
    projectEntry,
    ...tasks.flatMap((task) => [
      { id: task.id, at: task.createdAt, label: t("Task created"), text: task.title, glyph: ListChecks },
      ...(task.completedAt ? [{ id: `${task.id}-done`, at: task.completedAt, label: t("Task completed"), text: task.title, glyph: CheckCircle2 }] : []),
      ...task.comments.map((comment) => ({ id: comment.id, at: comment.at, label: t("Comment added"), text: task.title, glyph: MessageSquare })),
    ]),
    ...files.map((file) => ({ id: file.id, at: file.createdAt, label: t("File uploaded"), text: file.name, glyph: File })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}
