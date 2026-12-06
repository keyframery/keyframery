"use client"

import { FolderKanban, LayoutGrid, List, Plus, Search } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input, InputGroup } from "@/components/ui/input"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import type { Member, Project, Task } from "./data"
import { useT } from "./i18n"
import { Choice, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { CreateProjectDialog } from "./projects-create"
import { ProjectDetailPage } from "./projects-detail"
import { ProjectDate, projectPath, ProjectProgress, ProjectStatus, projectStatuses } from "./projects-kit"
import { useProjectsT } from "./projects-strings"
import { useRouter, type RouteDef } from "./router"
import { can, useStore } from "./store"

type ProjectRow = { project: Project; lead: Member | undefined; tasks: Task[] }

function ProjectTile({ project, lead, tasks, showTasks }: ProjectRow & { showTasks: boolean }) {
  const t = useProjectsT()
  const ui = useT()
  return (
    <Card className="h-full gap-4">
      <CardHeader className="gap-2">
        <div className="flex items-center justify-between gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-[color-mix(in_oklab,var(--project-color)_14%,transparent)] text-[color:color-mix(in_oklab,var(--project-color)_72%,var(--foreground))]" style={{ "--project-color": project.color } as React.CSSProperties}>
            <FolderKanban {...icon} />
          </div>
          <ProjectStatus status={project.status} />
        </div>
        <CardTitle render={<h2 />}>
          <InlineLink to={projectPath(project.id)} className="block whitespace-normal text-[15px] wrap-anywhere">
            <bdi>{project.name}</bdi>
          </InlineLink>
        </CardTitle>
        {project.description && <p dir="auto" className="min-h-10 text-[13px] leading-5 text-muted-foreground wrap-anywhere">{project.description}</p>}
      </CardHeader>
      <CardContent className="mt-auto space-y-4">
        {showTasks && <ProjectProgress tasks={tasks} />}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="flex min-w-0 items-center gap-2" title={t("Project lead")}>
            <PersonAvatar person={lead} />
            <bdi className="truncate">{lead?.name ?? "—"}</bdi>
          </span>
          <span className="text-xs text-muted-foreground">{t("Due")} <ProjectDate value={project.dueAt} /></span>
        </div>
      </CardContent>
    </Card>
  )
}

function ProjectsTable({ rows, showTasks }: { rows: ProjectRow[]; showTasks: boolean }) {
  const t = useProjectsT()
  const ui = useT()
  return (
    <Card className="min-w-0 py-0">
      <Table aria-label={ui("Projects")} className="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:1rem]">
        <TableHeader>
          <TableRow>
            <TableHead className="text-start">{ui("Project")}</TableHead>
            <TableHead className="w-27 text-start sm:w-30">{ui("Status")}</TableHead>
            <TableHead className="hidden w-34 text-start md:table-cell lg:w-40">{t("Project lead")}</TableHead>
            {showTasks && <TableHead className="hidden w-34 text-start lg:table-cell xl:w-42">{t("Task progress")}</TableHead>}
            <TableHead className="hidden w-30 text-start sm:table-cell lg:w-33">{ui("Due date")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ project, lead, tasks }) => (
            <TableRow key={project.id}>
              <TableCell className="py-2">
                <InlineLink to={projectPath(project.id)} className="block max-w-full whitespace-normal text-start wrap-anywhere"><bdi>{project.name}</bdi></InlineLink>
                <span className="block text-xs text-muted-foreground sm:hidden"><ProjectDate value={project.dueAt} /></span>
                {project.description && <span className="hidden truncate text-xs text-muted-foreground sm:block" dir="auto">{project.description}</span>}
              </TableCell>
              <TableCell><ProjectStatus status={project.status} /></TableCell>
              <TableCell className="hidden md:table-cell">
                <span className="flex min-w-0 items-center gap-2">
                  <PersonAvatar person={lead} />
                  <bdi className="truncate">{lead?.name ?? "—"}</bdi>
                </span>
              </TableCell>
              {showTasks && <TableCell className="hidden lg:table-cell"><ProjectProgress tasks={tasks} /></TableCell>}
              <TableCell className="hidden text-muted-foreground sm:table-cell"><ProjectDate value={project.dueAt} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}

function ProjectsPage() {
  const t = useProjectsT()
  const ui = useT()
  const router = useRouter()
  const { state } = useStore()
  const writable = can(state, "projects:write")
  const showTasks = can(state, "tasks:read")
  const grid = router.query.get("view") === "grid"
  const creating = writable && router.query.get("new") === "1"
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState("all")
  const term = search.trim().toLocaleLowerCase()
  const rows = state.projects
    .filter((project) => (status === "all" || project.status === status) && [project.name, project.description].some((text) => text.toLocaleLowerCase().includes(term)))
    .map((project) => ({
      project,
      lead: state.team.find(({ id }) => id === project.leadId),
      tasks: showTasks ? state.tasks.filter(({ projectId }) => projectId === project.id) : [],
    }))

  return (
    <div className={pageStack}>
      <PageHeader
        title={ui("Projects")} description={t("Track clinic rollouts and product work across the team.")}
        actions={writable && <Button variant="primary" onClick={() => router.setQuery({ new: "1" }, { replace: true })}><Plus {...icon} />{t("New project")}</Button>}
      />
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-full sm:w-60">
          <Search {...icon} />
          <Input aria-label={t("Search projects")} placeholder={t("Search projects")} value={search} onChange={(event) => setSearch(event.target.value)} />
        </InputGroup>
        <Choice
          label={t("Project status")} value={status} onChange={setStatus} className="w-36"
          options={[{ value: "all", label: t("All statuses") }, ...Object.entries(projectStatuses).map(([value, label]) => ({ value, label: t(label) }))]}
        />
        <SegmentedControl
          value={grid ? "grid" : "list"} aria-label={t("Project view")} className="ms-auto [--segmented-control-height:1.75rem]"
          onValueChange={(value) => value && router.setQuery({ view: value === "grid" ? "grid" : null })}
        >
          <SegmentedControlItem value="list"><List {...icon} />{t("List")}</SegmentedControlItem>
          <SegmentedControlItem value="grid"><LayoutGrid {...icon} />{t("Grid")}</SegmentedControlItem>
        </SegmentedControl>
      </div>
      {rows.length === 0 ? (
        <Empty className="min-h-52 rounded-[14px] border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><FolderKanban {...icon} /></EmptyMedia>
            <EmptyTitle>{t(state.projects.length ? "No matching projects" : "No projects yet")}</EmptyTitle>
          </EmptyHeader>
          {(term || status !== "all") && <Button onClick={() => {
              setSearch("")
              setStatus("all")
            }}>{t("Clear filters")}</Button>}
        </Empty>
      ) : grid ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => <ProjectTile key={row.project.id} {...row} showTasks={showTasks} />)}
        </div>
      ) : <ProjectsTable rows={rows} showTasks={showTasks} />}
      {creating && <CreateProjectDialog onClose={() => router.setQuery({ new: null }, { replace: true })} />}
    </div>
  )
}

export const projectsRoutes: RouteDef[] = [
  { pattern: "/projects", title: "Projects", permission: "projects:read", render: () => <ProjectsPage /> },
  {
    pattern: "/projects/:id", title: "Project", permission: "projects:read",
    crumbs: () => [{ label: "Projects", to: "/projects" }, { label: "Project" }],
    render: ({ params }) => <ProjectDetailPage key={params.id} id={params.id} />,
  },
]
