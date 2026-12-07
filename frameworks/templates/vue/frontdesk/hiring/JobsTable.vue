<script setup lang="ts">
import { computed, h } from "vue"

import { DataTable, DataTableContent, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem } from "@/components/keyframery/menu"

import type { Job, Member } from "../data"
import { useDashboardFormat } from "../dashboard-widgets"
import { translate, useT } from "../i18n"
import { InlineLink, PersonAvatar } from "../kit"
import { useRouter } from "../router"
import { toaster, useStore } from "../store"
import { DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import JobStatusBadge from "./JobStatusBadge.vue"
import { activeCandidate, departments, hiringPath, jobPath, jobStatusName, jobTypeName } from "./hiring-data"

defineProps<{ editable: boolean }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const format = useDashboardFormat()
const labels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
type JobRow = Job & { manager?: Member; active: number; total: number }
const statuses = ["open", "draft", "closed"] as const
const rows = computed<JobRow[]>(() => state.jobs.map((job) => {
  const candidates = state.candidates.filter((candidate) => candidate.jobId === job.id)
  return { ...job, manager: state.team.find((member) => member.id === job.hiringManagerId), active: candidates.filter(activeCandidate).length, total: candidates.length }
}))
const columns = computed<DataTableColumnDef<JobRow>[]>(() => [
  {
    id: "title", header: t("Job"), accessor: (job) => `${job.title} ${job.department} ${job.location} ${translate(t.language, job.location)}`, sortValue: (job) => job.title,
    hideable: false, searchable: true,
    cell: (job) => h("div", { class: "flex min-w-0 flex-col items-start" }, [
      h(InlineLink, { to: jobPath(job.id), class: "text-start break-words whitespace-normal" }, () => job.title),
      h("bdi", { class: "text-xs text-muted-foreground" }, translate(t.language, job.location)),
    ]),
  },
  {
    id: "status", header: t("Status"), accessor: (job) => job.status, sortValue: (job) => statuses.indexOf(job.status),
    filter: { options: statuses.map((status) => ({ value: status, label: t(jobStatusName[status]) })) },
    cell: (job) => h(JobStatusBadge, { status: job.status }),
  },
  {
    id: "department", header: t("Department"), accessor: (job) => job.department, hideBelow: "lg",
    filter: { options: departments.filter((name) => rows.value.some((job) => job.department === name)).map((name) => ({ value: name, label: t(name) })) },
    cell: (job) => translate(t.language, job.department),
  },
  {
    id: "type", header: t("Type"), accessor: (job) => job.type, hideBelow: "lg",
    cell: (job) => h("span", { class: "whitespace-nowrap text-muted-foreground" }, t(jobTypeName[job.type])),
  },
  {
    id: "manager", header: t("Hiring manager"), accessor: (job) => job.manager?.name ?? "", hideBelow: "md", searchable: true,
    cell: (job) => h("span", { class: "flex items-center gap-2 whitespace-nowrap" }, [h(PersonAvatar, { person: job.manager }), job.manager?.name ?? t("Unassigned")]),
  },
  {
    id: "active", header: t("Candidates"), align: "end", accessor: (job) => job.active,
    cell: (job) => h("span", { class: "whitespace-nowrap tabular-nums" }, [
      h("span", { class: "font-medium" }, format.number(job.active)),
      h("span", { class: "text-muted-foreground" }, ` / ${format.number(job.total)}`),
    ]),
  },
  {
    id: "updatedAt", header: t("Updated"), hideBelow: "md", align: "end",
    cell: (job) => h("bdi", { class: "whitespace-nowrap tabular-nums text-muted-foreground" }, format.date(job.updatedAt)),
  },
])
function reopen(id: string) {
  try {
    actions.updateJob(id, { status: "open" })
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not save this job."))
  }
}
</script>

<template>
  <DataTable :data="rows" :columns="columns" :label="t('Jobs')" :selectable="false" :default-sort="{ id: 'status', direction: 'ascending' }"
    :default-page-size="20" class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]">
    <DataTableToolbar :search-placeholder="t('Search jobs')" :show-view="false" />
    <DataTableContent :row-labels="rowLabels" :empty-title="t('No jobs match')" :empty-description="t('Try another search or clear the filters.')" :column-labels="labels">
      <template #row-actions="{ row }">
        <MenuItem value="open" @click="router.navigate(jobPath(row.id))">{{ t("Open job") }}</MenuItem>
        <MenuItem value="pipeline" @click="router.navigate(`${hiringPath}?view=pipeline&job=${encodeURIComponent(row.id)}`)">{{ t("View pipeline") }}</MenuItem>
        <MenuItem v-if="editable" value="edit" @click="router.navigate(`${jobPath(row.id)}/edit`)">{{ t("Edit job") }}</MenuItem>
        <MenuItem v-if="editable && row.status !== 'open'" value="reopen" :data-agent-confirm="`${row.status === 'draft' ? 'Publishes' : 'Reopens'} the ${row.title} job to applications`"
          @click="reopen(row.id)">{{ t(row.status === "draft" ? "Publish job" : "Reopen job") }}</MenuItem>
      </template>
    </DataTableContent>
  </DataTable>
</template>
