import { DAY, TODAY, type Project, type Task } from "./data"
import { share, type ReportRow } from "./dashboard-widgets"
import type { Message } from "./i18n"
import { can, inRange, range, type Period, type State } from "./store"

/** Day buckets for a week, week buckets for longer periods. Every bucket is whole and the last one ends today,
    so the first week can start a few days before the period does. */
export function buckets(period: Period): [number, number][] {
  const [start, end] = range(period)
  const size = period === 7 ? DAY : 7 * DAY
  const count = Math.ceil((end - start) / size)
  return Array.from({ length: count }, (_, i) => [end - (count - i) * size, end - (count - i - 1) * size])
}

export const STATUS: { id: Task["status"]; label: Message }[] = [
  { id: "backlog", label: "Backlog" }, { id: "todo", label: "To do" }, { id: "in-progress", label: "In progress" }, { id: "review", label: "In review" }, { id: "done", label: "Done" },
]
export const projectStatusName: Record<Project["status"], Message> = { planning: "Planning", active: "Active", "on-hold": "On hold", complete: "Complete" }

export function projectsData(state: State, period: Period) {
  const showTasks = can(state, "tasks:read")
  const showTeam = can(state, "team:read")
  const team = showTeam ? state.team : []
  const visibleTasks = showTasks ? state.tasks : []
  const current = range(period)
  const previous = range(period, 1)
  const open = visibleTasks.filter((task) => task.status !== "done")
  const overdue = open.filter((task) => task.dueAt && Date.parse(task.dueAt) < TODAY)
  const completed = visibleTasks.filter((task) => task.completedAt && inRange(task.completedAt, current))
  const completedBefore = visibleTasks.filter((task) => task.completedAt && inRange(task.completedAt, previous))
  const onTime = completed.filter((task) => !task.dueAt || task.completedAt! <= task.dueAt)
  const onTimeBefore = completedBefore.filter((task) => !task.dueAt || task.completedAt! <= task.dueAt)
  const projects = state.projects.map((project) => {
    const tasks = visibleTasks.filter((task) => task.projectId === project.id)
    const done = tasks.filter((task) => task.status === "done").length
    return { project, tasks: tasks.length, done, progress: share(done, tasks.length), lead: team.find((member) => member.id === project.leadId) }
  }).sort((a, b) => (a.project.status === "complete" ? 1 : 0) - (b.project.status === "complete" ? 1 : 0) || a.project.dueAt.localeCompare(b.project.dueAt))
  const series = showTasks ? buckets(period).map(([from, to]) => ({
    from,
    created: visibleTasks.filter((task) => inRange(task.createdAt, [from, to])).length,
    completed: visibleTasks.filter((task) => task.completedAt && inRange(task.completedAt, [from, to])).length,
    open: visibleTasks.filter((task) => Date.parse(task.createdAt) < to && (!task.completedAt || Date.parse(task.completedAt) >= to)).length,
  })) : []
  const workload = team.map((member) => ({ member, value: open.filter((task) => task.assigneeIds.includes(member.id)).length }))
    .filter(({ value }) => value > 0).sort((a, b) => b.value - a.value)
  const upcoming = open.filter((task) => task.dueAt && Date.parse(task.dueAt) < TODAY + 14 * DAY)
    .sort((a, b) => a.dueAt!.localeCompare(b.dueAt!))
  return {
    showTasks, showTeam, team, projects, series, workload, upcoming, open, overdue, completed, completedBefore,
    active: state.projects.filter((project) => project.status === "active").length,
    onHold: state.projects.filter((project) => project.status === "on-hold").length,
    onTimeRate: share(onTime.length, completed.length), onTimeRateBefore: share(onTimeBefore.length, completedBefore.length),
    statuses: showTasks ? STATUS.map((status) => ({ ...status, value: visibleTasks.filter((task) => task.status === status.id).length })) : [],
  }
}

export function projectsReport(state: State, period: Period): ReportRow[] {
  if (!can(state, "projects:read")) return []
  const data = projectsData(state, period)
  const activeProjects: ReportRow = ["Project metrics", "Active projects", "", data.active, "projects"]
  if (!data.showTasks) return [activeProjects]
  return [
    activeProjects,
    ["Project metrics", "Open tasks", "", data.open.length, "tasks"],
    ["Project metrics", "Overdue tasks", "", data.overdue.length, "tasks"],
    ["Project metrics", "Tasks completed", "", data.completed.length, "tasks"],
    ["Project metrics", "On-time completion", "", (data.onTimeRate * 100).toFixed(2), "%"],
    ...data.projects.map(({ project, progress }): ReportRow => ["Project progress", "Tasks done", project.name, (progress * 100).toFixed(2), "%"]),
    ...data.series.map((row): ReportRow => ["Open tasks over time", "Open tasks", new Date(row.from).toISOString().slice(0, 10), row.open, "tasks"]),
    ...data.workload.map(({ member, value }): ReportRow => ["Workload", "Open tasks", member.name, value, "tasks"]),
  ]
}
