"use client"

import { BriefcaseBusiness, CalendarClock, Handshake, Plus, UsersRound } from "lucide-react"
import * as React from "react"

import { DataTableToolbar as ToolbarRoot } from "@/components/primitives/data-table"
import { Button } from "@/components/ui/button"
import { DataTableFilters, DataTableReset, DataTableSearch, type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable, DataTableContent } from "./table"
import { MenuItem } from "@/components/ui/menu"
import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/ui/stat"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

import { CandidatePage } from "./hiring-candidate"
import { JobFormPage, JobPage } from "./hiring-job"
import {
  CandidatePipeline, departments, hiringPath, JobStatusBadge, jobPath, jobStatusName, jobTypeName, useCandidateMove,
} from "./hiring-kit"
import type { Job, Member } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import type { Message } from "./i18n"
import { useT } from "./i18n"
import { Choice, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, toaster, useStore } from "./store"
import { counted, fill } from "./team-strings"

export const hiringRoutes: RouteDef[] = [
  { pattern: hiringPath, title: "Hiring", permission: "hiring:read", render: () => <HiringPage /> },
  {
    pattern: `${hiringPath}/new`, title: "Create job", permission: "hiring:write",
    crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Create job" }],
    render: () => <JobFormPage key="new" />,
  },
  {
    pattern: `${hiringPath}/candidates/:id`, title: "Candidate", permission: "hiring:read",
    crumbs: () => [{ label: "Hiring", to: `${hiringPath}?view=pipeline` }, { label: "Candidate" }],
    render: ({ params }) => <CandidatePage key={params.id} id={params.id} />,
  },
  {
    pattern: `${hiringPath}/:id/edit`, title: "Edit job", permission: "hiring:write",
    crumbs: ({ params }) => [{ label: "Hiring", to: hiringPath }, { label: "Job", to: jobPath(params.id) }, { label: "Edit job" }],
    render: ({ params }) => <JobFormPage key={params.id} id={params.id} />,
  },
  {
    pattern: `${hiringPath}/:id`, title: "Job", permission: "hiring:read",
    crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Job" }],
    render: ({ params }) => <JobPage key={params.id} id={params.id} />,
  },
]

type JobRow = Job & { manager?: Member; active: number; total: number }

function HiringPage() {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const pipeline = router.query.get("view") === "pipeline"
  const editable = can(state, "hiring:write")
  const active = state.candidates.filter((candidate) => candidate.stage !== "hired" && candidate.stage !== "rejected")
  const openJobs = state.jobs.filter((job) => job.status === "open")

  const stats = [
    { label: t("Open jobs"), Icon: BriefcaseBusiness, value: openJobs.length, detail: counted(t, state.jobs.filter((job) => job.status === "draft").length, "{count} draft waiting", "{count} drafts waiting") },
    { label: t("Active candidates"), Icon: UsersRound, value: active.length, detail: counted(t, state.candidates.length, "{count} application in total", "{count} applications in total") },
    { label: t("In interviews"), Icon: CalendarClock, value: state.candidates.filter((candidate) => candidate.stage === "interview").length, detail: t("Across every open job") },
    { label: t("Offers out"), Icon: Handshake, value: state.candidates.filter((candidate) => candidate.stage === "offer").length, detail: counted(t, state.candidates.filter((candidate) => candidate.stage === "hired").length, "{count} hire so far", "{count} hires so far") },
  ]

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Hiring")}
        description={t("Open roles at Larkspur and the people applying for them.")}
        actions={editable && (
          <Button variant="primary" render={<a {...linkProps(router, `${hiringPath}/new`)} />}>
            <Plus {...icon} />{t("Create job")}
          </Button>
        )}
      />
      <StatGroup aria-label={t("Hiring in figures")} gridClassName="grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, Icon, value, detail }) => (
          <Stat key={label} label={label} value={value} formatValue={format.number} className="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
            <StatLabel />
            <StatIcon className="hidden sm:grid"><Icon aria-hidden /></StatIcon>
            <StatValue className="text-[24px] sm:text-[28px]">{(point) => <bdi dir="ltr"><Roll text={point.text} /></bdi>}</StatValue>
            <StatComparison className="whitespace-normal">{detail}</StatComparison>
          </Stat>
        ))}
      </StatGroup>
      <Tabs
        value={pipeline ? "pipeline" : "jobs"}
        onValueChange={(next) => router.setQuery({ view: next === "pipeline" ? "pipeline" : null }, { replace: false })}
        className="gap-[var(--fd-gap)]"
      >
        <TabsList aria-label={t("Hiring views")}>
          <TabsTab value="jobs" render={<a {...linkProps(router, hiringPath)} />}>{t("Jobs")}</TabsTab>
          <TabsTab value="pipeline" render={<a {...linkProps(router, `${hiringPath}?view=pipeline`)} />}>{t("Pipeline")}</TabsTab>
        </TabsList>
        <TabsPanel value="jobs">{!pipeline && <JobsTable editable={editable} />}</TabsPanel>
        <TabsPanel value="pipeline">{pipeline && <AllCandidates />}</TabsPanel>
      </Tabs>
    </div>
  )
}

function JobsTable({ editable }: { editable: boolean }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const runJob = (write: () => void) => {
    try {
      write()
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not save this job."))
    }
  }
  const rows = React.useMemo<JobRow[]>(() => state.jobs.map((job) => {
    const candidates = state.candidates.filter((candidate) => candidate.jobId === job.id)
    return {
      ...job, manager: state.team.find((member) => member.id === job.hiringManagerId),
      total: candidates.length, active: candidates.filter((candidate) => candidate.stage !== "hired" && candidate.stage !== "rejected").length,
    }
  }), [state.jobs, state.candidates, state.team])

  const columns = React.useMemo<DataTableColumnDef<JobRow>[]>(() => [
    {
      id: "title", header: t("Job"), accessor: (job) => `${job.title} ${job.department} ${job.location}`, sortValue: (job) => job.title,
      hideable: false, searchable: true,
      cell: (job) => (
        <div className="flex min-w-0 flex-col items-start">
          <InlineLink to={jobPath(job.id)} className="text-start break-words whitespace-normal">{job.title}</InlineLink>
          <bdi className="text-xs text-muted-foreground">{job.location}</bdi>
        </div>
      ),
    },
    {
      id: "status", header: t("Status"), accessor: (job) => job.status,
      sortValue: (job) => ["open", "draft", "closed"].indexOf(job.status),
      filter: { options: (["open", "draft", "closed"] as const).map((status) => ({ value: status, label: t(jobStatusName[status]) })) },
      cell: (job) => <JobStatusBadge status={job.status} />,
    },
    {
      id: "department", header: t("Department"), accessor: (job) => job.department, hideBelow: "lg",
      filter: { options: departments.filter((name) => rows.some((job) => job.department === name)).map((name) => ({ value: name, label: t(name) })) },
      cell: (job) => t(job.department as Message),
    },
    {
      id: "type", header: t("Type"), accessor: (job) => job.type, hideBelow: "lg",
      cell: (job) => <span className="whitespace-nowrap text-muted-foreground">{t(jobTypeName[job.type])}</span>,
    },
    {
      id: "manager", header: t("Hiring manager"), accessor: (job) => job.manager?.name ?? "", hideBelow: "md", searchable: true,
      cell: (job) => <span className="flex items-center gap-2 whitespace-nowrap"><PersonAvatar person={job.manager} />{job.manager?.name ?? t("Unassigned")}</span>,
    },
    {
      id: "active", header: t("Candidates"), align: "end", accessor: (job) => job.active,
      cell: (job) => (
        <span className="whitespace-nowrap tabular-nums">
          <span className="font-medium">{format.number(job.active)}</span>
          <span className="text-muted-foreground"> / {format.number(job.total)}</span>
        </span>
      ),
    },
    {
      id: "updatedAt", header: t("Updated"), hideBelow: "md", align: "end",
      cell: (job) => <bdi className="whitespace-nowrap tabular-nums text-muted-foreground">{format.date(job.updatedAt)}</bdi>,
    },
  ], [format, rows, t])

  return (
    <DataTable<JobRow>
      data={rows} columns={columns} label={t("Jobs")} selectable={false}
      defaultSort={{ id: "status", direction: "ascending" }}
      className="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
      defaultPageSize={20}
    >
      <ToolbarRoot className="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
        <DataTableSearch placeholder={t("Search jobs")} />
        <DataTableFilters />
        <DataTableReset>{t("Reset")}</DataTableReset>
      </ToolbarRoot>
      <DataTableContent
        emptyTitle={t("No jobs match")}
        emptyDescription={t("Try another search or clear the filters.")}
        rowActions={((job: JobRow) => <>
          <MenuItem value="open" onClick={() => router.navigate(jobPath(job.id))}>{t("Open job")}</MenuItem>
          <MenuItem value="pipeline" onClick={() => router.navigate(`${hiringPath}?view=pipeline&job=${encodeURIComponent(job.id)}`)}>{t("View pipeline")}</MenuItem>
          {editable && <MenuItem value="edit" onClick={() => router.navigate(`${jobPath(job.id)}/edit`)}>{t("Edit job")}</MenuItem>}
          {editable && job.status !== "open" && <MenuItem value="reopen" data-agent-confirm={`${job.status === "draft" ? "Publishes" : "Reopens"} the ${job.title} job to applications`} onClick={() => runJob(() => actions.updateJob(job.id, { status: "open" }))}>{job.status === "draft" ? t("Publish job") : t("Reopen job")}</MenuItem>}
        </>) as (row: never) => React.ReactNode}
      />
    </DataTable>
  )
}

function AllCandidates() {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const { move, dialog, editable } = useCandidateMove()
  const jobId = router.query.get("job")
  const job = state.jobs.find((row) => row.id === jobId)
  const candidates = job ? state.candidates.filter((candidate) => candidate.jobId === job.id) : state.candidates
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Choice
          label={t("Job")}
          className="w-auto min-w-56 max-sm:w-full"
          value={job?.id ?? "all"}
          onChange={(value) => router.setQuery({ job: value === "all" ? null : value })}
          options={[{ value: "all", label: t("All jobs") }, ...state.jobs.map((row) => ({ value: row.id, label: row.title }))]}
        />
        <span className="text-[13px] text-muted-foreground">{counted(t, candidates.length, "{count} candidate", "{count} candidates")}</span>
      </div>
      <CandidatePipeline candidates={candidates} jobs={state.jobs} editable={editable} move={move} showJob={!job} />
      {dialog}
    </div>
  )
}
