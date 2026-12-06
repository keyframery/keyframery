"use client"

import { CalendarDays, CheckCircle2, File, FolderKanban, ListChecks, MessageSquare, Plus } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

import type { Project, Task, WorkspaceFile } from "./data"
import { ErrorPage } from "./errors"
import { useLanguage, useT } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { ProjectDate, projectPath, ProjectProgress, ProjectStatus } from "./projects-kit"
import { useProjectsT } from "./projects-strings"
import { linkProps, useRouter } from "./router"
import { can, useStore, type State } from "./store"

const sections = [
  { id: "overview", title: "Overview" },
  { id: "tasks", title: "Tasks", permission: "tasks:read" },
  { id: "files", title: "Files", permission: "files:read" },
  { id: "team", title: "Team", permission: "team:read" },
  { id: "activity", title: "Activity" },
] as const

const taskStatuses = { backlog: "Backlog", todo: "To do", "in-progress": "In progress", review: "In review", done: "Done" } as const

function ProjectOverview({ project, tasks, files, state, showTasks }: { project: Project; tasks: Task[]; files: WorkspaceFile[]; state: State; showTasks: boolean }) {
  const t = useProjectsT()
  const ui = useT()
  const router = useRouter()
  const lead = state.team.find(({ id }) => id === project.leadId)
  const activity = useActivity(project, tasks, files).slice(0, 4)
  const upNext = tasks.filter(({ status }) => status !== "done")
    .sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999")).slice(0, 4)
  const activityPath = projectPath(project.id) + "?tab=activity"
  return (
    <div className={`grid gap-4 ${showTasks ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}>
      <Card className="gap-4">
        <CardHeader>
          <CardTitle render={<h2 />}>{t("Project details")}</CardTitle>
        </CardHeader>
        <CardContent>
          {project.description && <p className="mb-5 leading-relaxed wrap-anywhere" dir="auto">{project.description}</p>}
          <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-3">
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">{t("Project lead")}</dt>
              <dd className="flex items-center gap-2"><PersonAvatar person={lead} /><bdi className="truncate">{lead?.name ?? "—"}</bdi></dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs text-muted-foreground">{t("Start date")}</dt>
              <dd><ProjectDate value={project.startAt} /></dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs text-muted-foreground">{ui("Due date")}</dt>
              <dd><ProjectDate value={project.dueAt} /></dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      {showTasks && (
        <Card className="gap-4">
          <CardHeader><CardTitle render={<h2 />}>{t("Task progress")}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <ProjectProgress tasks={tasks} />
            <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4">
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">{t("Done")}</dt>
                <dd className="text-xl font-semibold tabular-nums">{tasks.filter(({ status }) => status === "done").length}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">{ui("Total")}</dt>
                <dd className="text-xl font-semibold tabular-nums">{tasks.length}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}
      {showTasks && (
        <Card className="min-w-0 gap-3">
          <CardHeader><CardTitle render={<h2 />}>{t("Up next")}</CardTitle></CardHeader>
          <CardContent>
            {upNext.length ? <ul className="divide-y divide-border">
              {upNext.map((task) => (
                <li key={task.id} className="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <InlineLink to={`/tasks/${encodeURIComponent(task.id)}`} className="block max-w-full truncate text-start"><bdi>{task.title}</bdi></InlineLink>
                    <span className="block text-xs text-muted-foreground">{t(taskStatuses[task.status])}</span>
                  </div>
                  <div className="flex shrink-0 -space-x-1.5 rtl:space-x-reverse">
                    {task.assigneeIds.slice(0, 2).map((id) => {
                      const person = state.team.find((member) => member.id === id)
                      return person && <span key={id} title={person.name} className="rounded-full ring-2 ring-card"><PersonAvatar person={person} /></span>
                    })}
                  </div>
                  <span className="w-20 shrink-0 text-end text-xs text-muted-foreground">{task.dueAt ? <ProjectDate value={task.dueAt} /> : t("No due date")}</span>
                </li>
              ))}
            </ul> : <p className="text-muted-foreground">{t("All tasks are complete")}</p>}
          </CardContent>
        </Card>
      )}
      <Card className="min-w-0 gap-3">
        <CardHeader>
          <CardTitle render={<h2 />}>{t("Recent activity")}</CardTitle>
          <CardAction><Button size="sm" variant="ghost" render={<a {...linkProps(router, activityPath)} />}>{t("View all")}</Button></CardAction>
        </CardHeader>
        <CardContent><ActivityList entries={activity} /></CardContent>
      </Card>
    </div>
  )
}

function ProjectTasks({ tasks, boardId }: { tasks: Task[]; boardId?: string }) {
  const t = useProjectsT()
  const ui = useT()
  const router = useRouter()
  const { state } = useStore()
  const boardPath = boardId && `/tasks/boards/${encodeURIComponent(boardId)}`
  return (
    <Card className="min-w-0 gap-3">
      <CardHeader>
        <CardTitle render={<h2 />}>{ui("Tasks")}</CardTitle>
        {boardPath && router.canOpen(boardPath) && <CardAction><Button size="sm" render={<a {...linkProps(router, boardPath)} />}><ListChecks {...icon} />{t("View board")}</Button></CardAction>}
      </CardHeader>
      <CardContent>
        {tasks.length ? (
          <Table aria-label={ui("Tasks")} className="w-full table-fixed [--table-padding:0.375rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">{t("Name")}</TableHead>
                <TableHead className="w-24 text-start sm:w-28">{ui("Status")}</TableHead>
                <TableHead className="hidden w-32 text-start md:table-cell">{t("Assignees")}</TableHead>
                <TableHead className="hidden w-32 text-start sm:table-cell">{ui("Due date")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="py-2">
                    <InlineLink to={`/tasks/${encodeURIComponent(task.id)}`} className="block whitespace-normal text-start wrap-anywhere"><bdi>{task.title}</bdi></InlineLink>
                    <span className="block text-xs text-muted-foreground sm:hidden">{task.dueAt ? <ProjectDate value={task.dueAt} /> : t("No due date")}</span>
                  </TableCell>
                  <TableCell><Badge variant={task.status === "done" ? "success" : "secondary"}>{t(taskStatuses[task.status])}</Badge></TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="flex -space-x-1.5 rtl:space-x-reverse">
                      {task.assigneeIds.map((id) => {
                        const person = state.team.find((member) => member.id === id)
                        return person && <span key={id} title={person.name} className="rounded-full ring-2 ring-card"><PersonAvatar person={person} /><span className="sr-only">{person.name}</span></span>
                      })}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{task.dueAt ? <ProjectDate value={task.dueAt} /> : t("No due date")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="text-muted-foreground">{t("No tasks in this project")}</p>}
      </CardContent>
    </Card>
  )
}

function ProjectFiles({ files, folderId }: { files: WorkspaceFile[]; folderId?: string }) {
  const t = useProjectsT()
  const ui = useT()
  const router = useRouter()
  const language = useLanguage()
  const size = new Intl.NumberFormat(language, { style: "unit", unit: "kilobyte", maximumFractionDigits: 1 })
  const folderPath = folderId && `/files/folders/${encodeURIComponent(folderId)}`
  return (
    <Card className="min-w-0 gap-3">
      <CardHeader>
        <CardTitle render={<h2 />}>{ui("Files")}</CardTitle>
        {folderPath && router.canOpen(folderPath) && (
          <CardAction>
            <Button size="sm" render={<a {...linkProps(router, folderPath)} />} className="max-sm:px-2">{t("Open project folder")}</Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {files.length ? (
          <Table aria-label={ui("Files")} className="w-full table-fixed [--table-padding:0.375rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">{t("Name")}</TableHead>
                <TableHead className="w-20 text-start sm:w-32">{t("Size")}</TableHead>
                <TableHead className="hidden w-32 text-start sm:table-cell">{t("Updated")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.map((file) => (
                <TableRow key={file.id}>
                  <TableCell className="py-2">
                    <InlineLink to={`/files/${encodeURIComponent(file.id)}`} className="block whitespace-normal text-start wrap-anywhere"><bdi>{file.name}</bdi></InlineLink>
                    <span className="block text-xs text-muted-foreground sm:hidden"><ProjectDate value={file.updatedAt} /></span>
                  </TableCell>
                  <TableCell className="text-muted-foreground"><bdi>{size.format(file.size / 1000)}</bdi></TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell"><ProjectDate value={file.updatedAt} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="text-muted-foreground">{t("No files in this project")}</p>}
      </CardContent>
    </Card>
  )
}

function ProjectTeam({ project, state }: { project: Project; state: State }) {
  const t = useProjectsT()
  const ui = useT()
  const members = state.team.filter(({ id }) => project.memberIds.includes(id))
  return (
    <Card className="gap-3">
      <CardHeader><CardTitle render={<h2 />}>{ui("Team")}</CardTitle></CardHeader>
      <CardContent>
        {members.length ? (
          <ul className="divide-y divide-border">
            {members.map((person) => (
              <li key={person.id} className="flex items-center gap-3 py-2.5">
                <PersonAvatar person={person} size="md" />
                <div className="min-w-0 flex-1">
                  <bdi className="block truncate font-medium">{person.name}</bdi>
                  <bdi className="block truncate text-xs text-muted-foreground">{person.title}</bdi>
                </div>
                {person.id === project.leadId && <Badge variant="outline">{t("Project lead")}</Badge>}
              </li>
            ))}
          </ul>
        ) : <p className="text-muted-foreground">{t("No team members in this project")}</p>}
      </CardContent>
    </Card>
  )
}

function useActivity(project: Project, tasks: Task[], files: WorkspaceFile[]) {
  const t = useProjectsT()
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

function ActivityList({ entries }: { entries: ReturnType<typeof useActivity> }) {
  return (
    <ol className="divide-y divide-border">
      {entries.map(({ id, at, label, text, glyph: Glyph }) => (
        <li key={id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Glyph {...icon} /></span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="font-medium">{label}</div>
            <div className="text-muted-foreground wrap-anywhere"><bdi>{text}</bdi></div>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground"><ProjectDate value={at} /></span>
        </li>
      ))}
    </ol>
  )
}

function ProjectActivity({ project, tasks, files }: { project: Project; tasks: Task[]; files: WorkspaceFile[] }) {
  const ui = useT()
  const entries = useActivity(project, tasks, files)
  return (
    <Card className="gap-3">
      <CardHeader><CardTitle render={<h2 />}>{ui("Activity")}</CardTitle></CardHeader>
      <CardContent><ActivityList entries={entries} /></CardContent>
    </Card>
  )
}

export function ProjectDetailPage({ id }: { id: string }) {
  const t = useProjectsT()
  const ui = useT()
  const router = useRouter()
  const { state } = useStore()
  const project = state.projects.find((item) => item.id === id)
  if (!project) return <ErrorPage code="404" />

  const views = sections.filter((section) => !("permission" in section) || can(state, section.permission))
  const view = views.find(({ id }) => id === router.query.get("tab"))?.id ?? "overview"
  const showTasks = can(state, "tasks:read")
  const tasks = showTasks ? state.tasks.filter(({ projectId }) => projectId === id) : []
  const files = can(state, "files:read") ? state.files.filter(({ projectId }) => projectId === id) : []
  const board = state.boards.find(({ projectId }) => projectId === id)
  const folder = state.folders.find(({ projectId, parentId }) => projectId === id && !parentId)
  const destination = (tab: string) => projectPath(id) + (tab === "overview" ? "" : `?tab=${tab}`)

  return (
    <div className={pageStack}>
      <PageHeader
        title={<bdi className="wrap-anywhere">{project.name}</bdi>}
        back={{ to: "/projects", label: ui("Projects") }}
        badges={<ProjectStatus status={project.status} />}
        actions={<p className="flex items-center gap-2 text-[13px] text-muted-foreground"><CalendarDays {...icon} />{t("Due")} <ProjectDate value={project.dueAt} /></p>}
      />
      <Tabs value={view} onValueChange={(value) => value && value !== view && router.navigate(destination(value))} className="min-w-0 gap-[var(--fd-section)]">
        <TabsList aria-label={t("Project sections")} className="max-w-full overflow-x-auto">
          {views.map(({ id, title }) => <TabsTab key={id} value={id} render={<a {...linkProps(router, destination(id))} />}>{ui(title)}</TabsTab>)}
        </TabsList>
        <TabsPanel value={view} className="min-w-0">
          {view === "overview" && <ProjectOverview project={project} tasks={tasks} files={files} state={state} showTasks={showTasks} />}
          {view === "tasks" && <ProjectTasks tasks={tasks} boardId={board?.id} />}
          {view === "files" && <ProjectFiles files={files} folderId={folder?.id} />}
          {view === "team" && <ProjectTeam project={project} state={state} />}
          {view === "activity" && <ProjectActivity project={project} tasks={tasks} files={files} />}
        </TabsPanel>
      </Tabs>
    </div>
  )
}
