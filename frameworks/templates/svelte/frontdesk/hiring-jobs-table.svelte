<script lang="ts">
  import { DataTableFilters, DataTableReset, DataTableSearch, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { parts } from "$lib/components/keyframery/data-table/parts"
  import { MenuItem } from "$lib/components/keyframery/menu"

  import type { Job, Member } from "./data"
  import { useDashboardFormat } from "./dashboard-widgets"
  import JobStatus from "./hiring-job-status.svelte"
  import { departments, hiringPath, jobPath, jobStatusName, jobTypeName } from "./hiring-kit"
  import { translate, useT } from "./i18n"
  import { InlineLink, PersonAvatar } from "./kit"
  import { useRouter } from "./router.svelte"
  import { toaster, useStore } from "./store.svelte"
  import TableContent from "./table-content.svelte"
  import DataTable from "./table.svelte"

  type JobRow = Job & { manager?: Member; active: number; total: number }

  let { editable }: { editable: boolean } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const getRowId = (job: Job) => job.id
  const statusOrder = ["open", "draft", "closed"] as const

  let rows: JobRow[] = $derived(store.state.jobs.map((job) => {
    const candidates = store.state.candidates.filter((candidate) => candidate.jobId === job.id)
    return {
      ...job, manager: store.state.team.find((member) => member.id === job.hiringManagerId),
      total: candidates.length, active: candidates.filter((candidate) => candidate.stage !== "hired" && candidate.stage !== "rejected").length,
    }
  }))
  let columns: DataTableColumnDef<JobRow>[] = $derived([
    { id: "title", header: t("Job"), accessor: (job) => `${job.title} ${job.department} ${job.location} ${translate(t.language, job.location)}`, sortValue: (job) => job.title, hideable: false, searchable: true, cell: title },
    { id: "status", header: t("Status"), accessor: (job) => job.status, sortValue: (job) => statusOrder.indexOf(job.status),
      filter: { options: statusOrder.map((value) => ({ value, label: t(jobStatusName[value]) })) }, cell: status },
    { id: "department", header: t("Department"), accessor: (job) => job.department, hideBelow: "lg",
      filter: { options: departments.filter((name) => rows.some((job) => job.department === name)).map((value) => ({ value, label: t(value) })) }, cell: department },
    { id: "type", header: t("Type"), accessor: (job) => job.type, hideBelow: "lg", cell: typeCell },
    { id: "manager", header: t("Hiring manager"), accessor: (job) => job.manager?.name ?? "", hideBelow: "md", searchable: true, cell: manager },
    { id: "active", header: t("Candidates"), align: "end", accessor: (job) => job.active, cell: active },
    { id: "updatedAt", header: t("Updated"), hideBelow: "md", align: "end", cell: updated },
  ])
  let filters = $derived({ status: router.query.get("status")?.split(",").filter(Boolean) ?? [], department: router.query.get("department")?.split(",").filter(Boolean) ?? [] })
  let sortKey = $derived(router.query.get("sort") ?? "status")
  let sort = $derived(sortKey === "none" ? null : { id: sortKey.replace(/^-/, ""), direction: sortKey.startsWith("-") ? "descending" as const : "ascending" as const })

  function openJob(job: Job) {
    try {
      store.actions.updateJob(job.id, { status: "open" })
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not save this job."))
    }
  }
</script>

{#snippet title(job: JobRow)}
  <div class="flex min-w-0 flex-col items-start">
    <InlineLink to={jobPath(job.id)} class="text-start break-words whitespace-normal">{job.title}</InlineLink>
    <bdi class="text-xs text-muted-foreground">{translate(t.language, job.location)}</bdi>
  </div>
{/snippet}
{#snippet status(job: JobRow)}<JobStatus status={job.status} />{/snippet}
{#snippet department(job: JobRow)}{translate(t.language, job.department)}{/snippet}
{#snippet typeCell(job: JobRow)}<span class="whitespace-nowrap text-muted-foreground">{t(jobTypeName[job.type])}</span>{/snippet}
{#snippet manager(job: JobRow)}<span class="flex items-center gap-2 whitespace-nowrap"><PersonAvatar person={job.manager} />{job.manager?.name ?? t("Unassigned")}</span>{/snippet}
{#snippet active(job: JobRow)}
  <span class="whitespace-nowrap tabular-nums"><span class="font-medium">{format().number(job.active)}</span><span class="text-muted-foreground"> / {format().number(job.total)}</span></span>
{/snippet}
{#snippet updated(job: JobRow)}<bdi class="whitespace-nowrap tabular-nums text-muted-foreground">{format().date(job.updatedAt)}</bdi>{/snippet}
{#snippet rowActions(job: JobRow)}
  <MenuItem value="open" onclick={() => router.navigate(jobPath(job.id))}>{t("Open job")}</MenuItem>
  <MenuItem value="pipeline" onclick={() => router.navigate(`${hiringPath}?view=pipeline&job=${encodeURIComponent(job.id)}`)}>{t("View pipeline")}</MenuItem>
  {#if editable}
    <MenuItem value="edit" onclick={() => router.navigate(`${jobPath(job.id)}/edit`)}>{t("Edit job")}</MenuItem>
    {#if job.status !== "open"}
      <MenuItem value="reopen" data-agent-confirm={`${job.status === "draft" ? "Publishes" : "Reopens"} the ${job.title} job to applications`}
        onclick={() => openJob(job)}>{job.status === "draft" ? t("Publish job") : t("Reopen job")}</MenuItem>
    {/if}
  {/if}
{/snippet}

<DataTable data={rows} {columns} label={t("Jobs")} selectable={false} {getRowId}
  search={router.query.get("q") ?? ""} onSearchChange={(q) => router.setQuery({ q })}
  {filters} onFiltersChange={(next) => router.setQuery({ status: next.status?.join(",") ?? null, department: next.department?.join(",") ?? null })}
  {sort} onSortChange={(next) => router.setQuery({ sort: next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : "none" })}
  defaultSort={{ id: "status", direction: "ascending" }} defaultPageSize={20}
  class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]">
  <parts.Toolbar class="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
    <DataTableSearch placeholder={t("Search jobs")} /><DataTableFilters /><DataTableReset>{t("Reset")}</DataTableReset>
  </parts.Toolbar>
  <TableContent emptyTitle={t("No jobs match")} emptyDescription={t("Try another search or clear the filters.")} {rowActions} />
</DataTable>
