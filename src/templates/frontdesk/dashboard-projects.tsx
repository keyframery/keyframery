"use client"

import { CalendarClock, CircleCheckBig, Download, FolderKanban, ListTodo } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Meter, MeterIndicator, MeterTrack } from "@/components/ui/meter"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

import { DAY, TODAY, type Project, type Task } from "./data"
import {
  change, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RankedList, RecordLink,
  type ReportRow, SeriesChart, share, useDashboardFormat,
} from "./dashboard-widgets"
import { useT, type Message } from "./i18n"
import { csvCell, downloadText, icon, PageHeader, pageStack, PersonAvatar } from "./kit"
import { useRouter, type RouteDef } from "./router"
import { can, inRange, range, toaster, useStore, type Period, type State } from "./store"
import { counted, fill } from "./team-strings"

export const dashboardProjectsRoutes: RouteDef[] = [
  { pattern: "/dashboards/projects", title: "Projects dashboard", permission: "projects:read", render: () => <ProjectsDashboard /> },
]

const PERIODS = [7, 30, 90] as const
const PERIOD_LABELS = { 7: "7 days", 30: "30 days", 90: "90 days" } as const

/** The reporting period from the address, so a shared link opens the same view. */
export function usePeriod(): Period {
  const router = useRouter()
  const requested = Number(router.query.get("period"))
  return PERIODS.find((value) => value === requested) ?? 30
}

/** Header for a dashboard that lives on its own page: title, the period it covers, a period switch and a CSV export. */
export function StandaloneDashboardHeader({ title, period, report, name }: { title: string; period: Period; report: () => ReportRow[]; name: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const [from, to] = range(period)
  const exportCsv = () => {
    const rows = [["Section", "Metric", "Item", "Value", "Unit"], ...report().map(([section, metric, item, value, unit]) => [section, metric, /^\s*[=+@-]/.test(item) ? `'${item}` : item, value, unit])]
    const filename = `larkspur-${name}-${period}d.csv`
    downloadText(filename, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
    toaster.success(t("Report exported"), { description: filename })
  }
  return (
    <PageHeader
      title={title}
      description={`${format.day(from)} – ${format.date(to - 1)}`}
      actions={<>
        <SegmentedControl aria-label={t("Reporting period")} value={String(period)} onValueChange={(value) => value && router.setQuery({ period: value }, { replace: false })}>
          {PERIODS.map((value) => <SegmentedControlItem key={value} value={String(value)}>{t(PERIOD_LABELS[value])}</SegmentedControlItem>)}
        </SegmentedControl>
        {can(state, "export:read") && <Button aria-label={t("Export dashboard as CSV")} onClick={exportCsv}><Download {...icon} />{t("Export")}</Button>}
      </>}
    />
  )
}

/** Day buckets for a week, week buckets for longer periods. Every bucket is whole and the last one ends today,
    so the first week can start a few days before the period does. */
export function buckets(period: Period): [number, number][] {
  const [start, end] = range(period)
  const size = period === 7 ? DAY : 7 * DAY
  const count = Math.ceil((end - start) / size)
  return Array.from({ length: count }, (_, i) => [end - (count - i) * size, end - (count - i - 1) * size])
}

const STATUS: { id: Task["status"]; label: Message }[] = [
  { id: "backlog", label: "Backlog" }, { id: "todo", label: "To do" }, { id: "in-progress", label: "In progress" }, { id: "review", label: "In review" }, { id: "done", label: "Done" },
]
const projectStatusName: Record<Project["status"], Message> = { planning: "Planning", active: "Active", "on-hold": "On hold", complete: "Complete" }

function projectsData(state: State, period: Period) {
  const current = range(period)
  const previous = range(period, 1)
  const open = state.tasks.filter((task) => task.status !== "done")
  const overdue = open.filter((task) => task.dueAt && Date.parse(task.dueAt) < TODAY)
  const completed = state.tasks.filter((task) => task.completedAt && inRange(task.completedAt, current))
  const completedBefore = state.tasks.filter((task) => task.completedAt && inRange(task.completedAt, previous))
  const onTime = completed.filter((task) => !task.dueAt || task.completedAt! <= task.dueAt)
  const onTimeBefore = completedBefore.filter((task) => !task.dueAt || task.completedAt! <= task.dueAt)
  const projects = state.projects.map((project) => {
    const tasks = state.tasks.filter((task) => task.projectId === project.id)
    const done = tasks.filter((task) => task.status === "done").length
    return { project, tasks: tasks.length, done, progress: share(done, tasks.length), lead: state.team.find((member) => member.id === project.leadId) }
  }).sort((a, b) => (a.project.status === "complete" ? 1 : 0) - (b.project.status === "complete" ? 1 : 0) || a.project.dueAt.localeCompare(b.project.dueAt))
  const series = buckets(period).map(([from, to]) => ({
    from,
    created: state.tasks.filter((task) => inRange(task.createdAt, [from, to])).length,
    completed: state.tasks.filter((task) => task.completedAt && inRange(task.completedAt, [from, to])).length,
    open: state.tasks.filter((task) => Date.parse(task.createdAt) < to && (!task.completedAt || Date.parse(task.completedAt) >= to)).length,
  }))
  const workload = state.team.map((member) => ({ member, value: open.filter((task) => task.assigneeIds.includes(member.id)).length }))
    .filter(({ value }) => value > 0).sort((a, b) => b.value - a.value)
  const upcoming = open.filter((task) => task.dueAt && Date.parse(task.dueAt) < TODAY + 14 * DAY)
    .sort((a, b) => a.dueAt!.localeCompare(b.dueAt!))
  return {
    projects, series, workload, upcoming, open, overdue, completed, completedBefore,
    active: state.projects.filter((project) => project.status === "active").length,
    onHold: state.projects.filter((project) => project.status === "on-hold").length,
    onTimeRate: share(onTime.length, completed.length), onTimeRateBefore: share(onTimeBefore.length, completedBefore.length),
    statuses: STATUS.map((status) => ({ ...status, value: state.tasks.filter((task) => task.status === status.id).length })),
  }
}

export function projectsReport(state: State, period: Period): ReportRow[] {
  if (!can(state, "projects:read")) return []
  const data = projectsData(state, period)
  return [
    ["Project metrics", "Active projects", "", data.active, "projects"],
    ["Project metrics", "Open tasks", "", data.open.length, "tasks"],
    ["Project metrics", "Overdue tasks", "", data.overdue.length, "tasks"],
    ["Project metrics", "Tasks completed", "", data.completed.length, "tasks"],
    ["Project metrics", "On-time completion", "", (data.onTimeRate * 100).toFixed(2), "%"],
    ...data.projects.map(({ project, progress }): ReportRow => ["Project progress", "Tasks done", project.name, (progress * 100).toFixed(2), "%"]),
    ...data.series.map((row): ReportRow => ["Open tasks over time", "Open tasks", new Date(row.from).toISOString().slice(0, 10), row.open, "tasks"]),
    ...data.workload.map(({ member, value }): ReportRow => ["Workload", "Open tasks", member.name, value, "tasks"]),
  ]
}

function ProjectsDashboard() {
  const { state } = useStore()
  const t = useT()
  const format = useDashboardFormat()
  const period = usePeriod()
  const data = projectsData(state, period)
  const stats = [
    { label: t("Active projects"), value: data.active, format: format.number, comparison: counted(t, data.onHold, "{count} on hold", "{count} on hold"), icon: FolderKanban },
    { label: t("Open tasks"), value: data.open.length, format: format.number, comparison: counted(t, data.overdue.length, "{count} overdue", "{count} overdue"), downIsGood: true, icon: ListTodo },
    { label: t("Tasks completed"), value: data.completed.length, format: format.number, delta: change(data.completed.length, data.completedBefore.length), comparison: t("vs previous period"), icon: CircleCheckBig },
    { label: t("On-time completion"), value: data.onTimeRate, format: format.percent, delta: change(data.onTimeRate, data.onTimeRateBefore), comparison: t("vs previous period"), icon: CalendarClock },
  ]

  return (
    <div className={pageStack}>
      <StandaloneDashboardHeader title={t("Projects dashboard")} period={period} report={() => projectsReport(state, period)} name="projects" />
      <section aria-label={t("Projects dashboard")} className={dashboardStack}>
        <Metrics label={t("Project metrics")} items={stats} />
        <div className={dashboardGrid}>
          <Panel title={t("Project progress")} description={t("Share of each project’s tasks that are done")} className="lg:col-span-2" action={<PanelLink to="/projects">{t("All projects")}</PanelLink>}>
            <ul className="divide-y divide-border">
              {data.projects.map(({ project, tasks, done, progress, lead }) => {
                const late = project.status !== "complete" && Date.parse(project.dueAt) < TODAY
                return (
                  <li key={project.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: project.color }} />
                      <div className="min-w-0">
                        <RecordLink to={`/projects/${encodeURIComponent(project.id)}`}>{project.name}</RecordLink>
                        <p className="truncate text-[12px] text-muted-foreground">{lead?.name} · {late ? <span className="text-destructive">{fill(t("Due {date}"), { date: format.day(project.dueAt) })}</span> : fill(t("Due {date}"), { date: format.day(project.dueAt) })}</p>
                      </div>
                    </div>
                    <Meter value={done} max={Math.max(1, tasks)} aria-label={fill(t("{name} progress"), { name: project.name })} className="col-span-2 row-start-2 flex items-center gap-3 sm:col-span-1 sm:row-start-auto">
                      <MeterTrack className="flex-1" style={{ "--meter-fill": project.color } as React.CSSProperties}><MeterIndicator /></MeterTrack>
                      <span className="w-20 shrink-0 text-end text-[12px] text-muted-foreground tabular-nums">{format.number(done)}/{format.number(tasks)} · {format.percent(progress)}</span>
                    </Meter>
                    <Badge variant={project.status === "active" ? "success" : project.status === "on-hold" ? "outline" : "secondary"} className="justify-self-end">{t(projectStatusName[project.status])}</Badge>
                  </li>
                )
              })}
            </ul>
          </Panel>
          <Panel title={t("Tasks by status")} description={t("Every task across the workspace")}>
            <MixChart title={t("Tasks")} items={data.statuses.map((status) => ({ label: t(status.label), value: status.value }))} />
          </Panel>
        </div>
        <div className={dashboardGrid}>
          <Panel title={t("Open tasks over time")} description={period === 7 ? t("Open at the end of each day, with tasks created and completed") : t("Open at the end of each week, with tasks created and completed")} className="lg:col-span-2">
            <SeriesChart
              title={t("Open tasks over time")}
              type="bar"
              data={data.series.map((row) => ({ period: format.day(row.from), open: row.open, created: row.created, completed: row.completed }))}
              config={{ open: { label: t("Open"), color: "var(--chart-1)" }, created: { label: t("Created"), color: "var(--chart-2)" }, completed: { label: t("Completed"), color: "var(--chart-3)" } }}
              formatValue={format.number}
            />
          </Panel>
          <Panel title={t("Workload")} description={t("Open tasks by assignee")} action={<PanelLink to="/tasks">{t("All tasks")}</PanelLink>}>
            <RankedList items={data.workload.map(({ member, value }) => ({ label: member.name, value }))} total={data.open.length} />
          </Panel>
        </div>
        <Panel title={t("Upcoming deadlines")} description={t("Open tasks due in the next two weeks, overdue first")}>
          {data.upcoming.length ? (
            <ul className="grid gap-x-8 md:grid-cols-2">
              {data.upcoming.slice(0, 10).map((task) => {
                const project = state.projects.find((row) => row.id === task.projectId)
                const overdue = Date.parse(task.dueAt!) < TODAY
                const people = task.assigneeIds.map((id) => state.team.find((member) => member.id === id)).filter((member) => !!member)
                return (
                  <li key={task.id} className="flex min-w-0 items-center gap-3 border-b border-border py-2.5">
                    <span className={`w-14 shrink-0 text-[12px] tabular-nums ${overdue ? "font-medium text-destructive" : "text-muted-foreground"}`}><bdi>{format.day(task.dueAt!)}</bdi></span>
                    <div className="min-w-0 flex-1">
                      <RecordLink to={`/tasks?task=${encodeURIComponent(task.id)}`}>{task.title}</RecordLink>
                      <p className="truncate text-[12px] text-muted-foreground">{project?.name ?? t("No project")} · {t(STATUS.find((status) => status.id === task.status)!.label)}</p>
                    </div>
                    <span className="flex shrink-0 -space-x-1.5 rtl:space-x-reverse">{people.slice(0, 3).map((member) => <span key={member.id} className="rounded-full ring-2 ring-card"><PersonAvatar person={member} /></span>)}</span>
                  </li>
                )
              })}
            </ul>
          ) : <NoRecords>{t("Nothing due in the next two weeks.")}</NoRecords>}
        </Panel>
      </section>
    </div>
  )
}
