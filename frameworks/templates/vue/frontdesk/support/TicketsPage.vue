<script setup lang="ts">
import { Download } from "@lucide/vue"
import { computed, h } from "vue"

import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableBulkAction, DataTableBulkBar, DataTableContent, type DataTableBulkLabels, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "@/components/keyframery/data-table"

import type { Ticket } from "../data"
import { count, when } from "../format"
import { useLanguage } from "../i18n"
import { csvCell, downloadText, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { countKey, usePeopleT } from "../people-strings"
import { useRouter } from "../router"
import { can, toaster, useStore } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import { isTicketActive, ticketSla } from "../ticket-metrics"
import Priority from "./Priority.vue"
import TicketSla from "./TicketSla.vue"
import TicketStatus from "./TicketStatus.vue"
import { activityOrder, channelLabels, filterKeys, options, pageSizes, path, priorityLabels, slaLabels, statusLabels, useSlaClock } from "./ticket-values"

const readerLanguage = useLanguage()
const { state } = useStore()
const t = usePeopleT()
const router = useRouter()
const query = computed(() => router.query)
const now = useSlaClock()
const canExport = computed(() => can(state, "export:read"))
const rows = computed(() => [...state.tickets].sort(activityOrder))
const assignees = computed(() => new Map(state.team.map((person) => [person.id, person])))
const requesters = computed(() => new Map(state.contacts.map((person) => [person.id, person])))
const companies = computed(() => new Map(state.companies.map((company) => [company.id, company.name])))
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const bulkLabels = computed<DataTableBulkLabels | undefined>(() => readerLanguage.value === "en" ? undefined : {
  toolbar: t("Selected rows"),
  clear: t("Clear selection (Escape)"),
  selected: (n) => t(countKey(n, "{count} row selected", "{count} rows selected"), { count: count(n, readerLanguage.value) }),
})
const columns = computed<DataTableColumnDef<Ticket>[]>(() => [
  {
    id: "subject", header: t("Ticket"), hideable: false, searchable: true,
    accessor: (row) => ["#" + row.number, row.subject, requesters.value.get(row.contactId)?.name, companies.value.get(row.companyId)].filter(Boolean).join(" "),
    sortValue: (row) => row.number,
    cell: (row) => h("div", { class: "flex min-w-0 flex-col items-start gap-0.5 py-1" }, [
      h(InlineLink, {
        to: path + "/" + row.id,
        class: "w-full min-w-0 max-w-80 text-start whitespace-normal",
        label: t("Ticket {number}: {subject}", { number: row.number, subject: row.subject }),
      }, () => h("span", { class: "line-clamp-2 leading-4" }, row.subject)),
      h("span", { class: "max-w-full truncate text-[11.5px] text-muted-foreground" }, [
        h("bdi", { class: "tabular-nums" }, "#" + row.number), " · " + (companies.value.get(row.companyId) ?? t("Unknown requester")),
      ]),
      h("span", { class: "hidden flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-muted-foreground @max-[30rem]/data-table:flex" }, [
        h(Priority, { value: row.priority }),
        ticketSla(row, now.value) !== "none" ? h(TicketSla, { ticket: row, now: now.value }) : null,
      ]),
    ]),
  },
  { id: "status", header: t("Status"), filter: { title: t("Status"), options: options(statusLabels, t) }, cell: (row) => h(TicketStatus, { status: row.status }) },
  { id: "priority", header: t("Priority"), hideBelow: "sm", filter: { title: t("Priority"), options: options(priorityLabels, t) }, sortValue: (row) => Object.keys(priorityLabels).indexOf(row.priority), cell: (row) => h(Priority, { value: row.priority }) },
  {
    id: "assignee", header: t("Assignee"), hideBelow: "md",
    accessor: (row) => row.assigneeId ?? "unassigned",
    sortValue: (row) => assignees.value.get(row.assigneeId ?? "")?.name ?? t("Unassigned"),
    filter: {
      title: t("Assignee"),
      options: [
        { value: "unassigned", label: t("Unassigned") },
        ...[...assignees.value.values()].filter((person) => rows.value.some((row) => row.assigneeId === person.id))
          .map((person) => ({ value: person.id, label: person.name })),
      ],
    },
    cell: (row) => {
      const person = assignees.value.get(row.assigneeId ?? "")
      return person ? h("span", { class: "inline-flex items-center gap-2 whitespace-nowrap" }, [h(PersonAvatar, { person }), person.name])
        : h("span", { class: "text-muted-foreground" }, t("Unassigned"))
    },
  },
  { id: "sla", header: t("First response SLA"), hideBelow: "sm", accessor: (row) => ticketSla(row, now.value), filter: { title: t("SLA"), options: options(slaLabels, t) }, cell: (row) => h(TicketSla, { ticket: row, now: now.value }) },
  { id: "channel", header: t("Channel"), hideBelow: "lg", filter: { title: t("Channel"), options: options(channelLabels, t) }, cell: (row) => h("span", { class: "text-muted-foreground" }, t(channelLabels[row.channel])) },
  { id: "updatedAt", header: t("Updated"), hideBelow: "lg", cell: (row) => h("bdi", h("time", { datetime: row.updatedAt, class: "whitespace-nowrap text-muted-foreground tabular-nums" }, when(row.updatedAt, readerLanguage.value))) },
])

const sort = computed<DataTableSort | null>(() => {
  const param = query.value.get("sort") ?? ""
  const id = param.replace(/^-/, "")
  return columns.value.some((column) => column.id === id) ? { id, direction: param.startsWith("-") ? "descending" : "ascending" } : null
})
const pageSize = computed(() => Number(query.value.get("size")))
function exportTickets(tickets: Ticket[]) {
  downloadText("larkspur-support-tickets.csv", [
    ["Ticket", "Subject", "Company", "Status", "Priority", "Assignee", "First response SLA", "Channel", "Updated (UTC)"],
    ...tickets.map((row) => [row.number, row.subject, companies.value.get(row.companyId) ?? "", statusLabels[row.status], priorityLabels[row.priority],
      assignees.value.get(row.assigneeId ?? "")?.name ?? "Unassigned", slaLabels[ticketSla(row, now.value)], channelLabels[row.channel], row.updatedAt]),
  ].map((row) => row.map(csvCell).join(",")).join("\r\n"))
  toaster.success(t(countKey(tickets.length, "Exported 1 ticket", "Exported {count} tickets"), { count: count(tickets.length, readerLanguage.value) }))
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader
      :title="t('Tickets')"
      :description="`${t(countKey(rows.length, '1 ticket', '{count} tickets'), { count: count(rows.length, readerLanguage) })} · ${t('{count} open or pending', { count: count(rows.filter(isTicketActive).length, readerLanguage) })}`"
    ><template v-if="canExport" #actions><Button @click="() => exportTickets(rows)"><Download v-bind="icon" />{{ t("Export all") }}</Button></template></PageHeader>
    <DataTable
      :label="t('Tickets')"
      :data="rows"
      :columns="columns"
      :selectable="canExport"
      :search="query.get('q') ?? ''"
      @search-change="(q: string) => router.setQuery({ q, page: null })"
      :filters="Object.fromEntries(filterKeys.map((key) => [key, query.get(key)?.split(',').filter(Boolean) ?? []]))"
      @filters-change="(next: DataTableFilterValues) => router.setQuery({
        ...Object.fromEntries(filterKeys.map((key) => [key, next[key]?.join(',') ?? null])),
        page: null,
      })"
      :sort="sort"
      @sort-change="(next: DataTableSort | null) => router.setQuery({ sort: next ? `${next.direction === 'descending' ? '-' : ''}${next.id}` : null, page: null })"
      :hidden-columns="(query.get('hide')?.split(',') ?? []).filter((id) => id !== 'subject')"
      @hidden-columns-change="(next: string[]) => router.setQuery({ hide: next.join(',') })"
      :page="Math.max(1, Math.trunc(Number(query.get('page'))) || 1)"
      @page-change="(next: number, details: { reason?: string }) => {
        if (details.reason !== 'filter-change' && details.reason !== 'page-size-change') router.setQuery({ page: next > 1 ? String(next) : null })
      }"
      :page-size="pageSizes.includes(pageSize) ? pageSize : pageSizes[0]"
      @page-size-change="(next: number) => router.setQuery({ size: next === pageSizes[0] ? null : String(next), page: null })"
      :page-sizes="pageSizes"
    >
      <DataTableToolbar :search-placeholder="t('Ticket, subject or customer')" />
      <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="t('No tickets match')" :empty-description="t('Try another search or clear a filter.')" />
      <DataTableBulkBar v-if="canExport" :labels="bulkLabels" v-slot="{ selected }">
        <DataTableBulkAction :label="t('Export selected')" @click="exportTickets(rows.filter((row) => selected.includes(row.id)))">
          <template #icon><Download v-bind="icon" /></template>
        </DataTableBulkAction>
      </DataTableBulkBar>
      <DataTableFooter :label="t('tickets')" />
    </DataTable>
  </div>
</template>
