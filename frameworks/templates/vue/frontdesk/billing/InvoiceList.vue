<script setup lang="ts">
import { Plus } from "@lucide/vue"
import { computed, h, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card } from "@/components/keyframery/card"
import { DataTable, DataTableContent, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "@/components/keyframery/data-table"

import type { Invoice } from "../data"
import { count, date, money } from "../format"
import { icon, InlineLink, PageHeader, pageStack } from "../kit"
import { countKey, invoiceStatuses as statusLabels, usePeopleT } from "../people-strings"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import { invoicePath, isOutstanding, listPath } from "./invoice-path"
import InvoiceStatus from "./InvoiceStatus.vue"

const { state } = useStore()
const router = useRouter()
const t = usePeopleT()
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const q = computed(() => router.query)
const rows = computed(() => {
  const names = new Map(state.companies.map((company) => [company.id, company.name]))
  return state.invoices.map((invoice) => ({ ...invoice, companyName: names.get(invoice.companyId) ?? t("Former client") }))
})
const columns = computed<DataTableColumnDef<Invoice & { companyName: string }>[]>(() => [
  {
    id: "number", header: t("Invoice"), searchable: true, hideable: false, sticky: true,
    sortValue: (invoice) => Number(invoice.number.replace(/^INV-/, "")) || invoice.number,
    cell: (invoice) => h("div", { class: "grid justify-items-start @max-[30rem]/data-table:py-1" }, [
      h(InlineLink, { to: invoicePath(invoice) }, () => h("bdi", invoice.number)),
      h("span", { dir: "auto", class: "hidden max-w-36 truncate text-[11px] text-muted-foreground @max-[30rem]/data-table:block" }, invoice.companyName),
    ]),
  },
  { id: "companyName", header: t("Client"), searchable: true, hideBelow: "sm", cell: (invoice) => h("span", { class: "text-muted-foreground" }, invoice.companyName) },
  { id: "issuedAt", header: t("Issued"), hideBelow: "lg", cell: (invoice) => h("bdi", { class: "text-muted-foreground" }, date(invoice.issuedAt, state.appearance.language)) },
  { id: "dueAt", header: t("Due date"), hideBelow: "md", cell: (invoice) => h("bdi", { class: "text-muted-foreground" }, date(invoice.dueAt, state.appearance.language)) },
  {
    id: "status", header: t("Status"),
    filter: { title: t("Status"), options: Object.entries(statusLabels).map(([value, label]) => ({ value, label: t(label) })) },
    cell: (invoice) => h(InvoiceStatus, { status: invoice.status }),
  },
  { id: "total", header: t("Total"), align: "end", cell: (invoice) => h("bdi", { class: "font-medium" }, money(invoice.total, state.appearance.language)) },
])
const summary = computed(() => [
  { label: t("Outstanding"), invoices: rows.value.filter(isOutstanding) },
  { label: t("Overdue"), invoices: rows.value.filter((invoice) => invoice.status === "overdue") },
  { label: t("Collected"), invoices: rows.value.filter((invoice) => invoice.status === "paid") },
])
const sort = computed<DataTableSort>(() => {
  const param = q.value.get("sort") ?? "-number"
  const id = param.replace(/^-/, "")
  return columns.value.some((column) => column.id === id)
    ? { id, direction: param.startsWith("-") ? "descending" : "ascending" }
    : { id: "number", direction: "descending" }
})
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Invoices')" :description="t('Track client bills and payments across your workspace.')"><template v-if="router.canOpen(`${listPath}/new`)" #actions><Button variant="primary"><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${listPath}/new`))"><component :is="children" /></a></template><Plus v-bind="icon" />{{ t("Create invoice") }}</Button></template></PageHeader>
    <Card style="padding-block: 0">
      <dl class="m-0 grid grid-cols-3 divide-x divide-border rtl:divide-x-reverse">
        <div v-for="({ label, invoices }) in summary" :key="label" class="flex min-w-0 flex-col gap-1 px-3 py-3 sm:gap-1.5 sm:px-5 sm:py-4">
            <dt class="text-xs text-muted-foreground sm:text-[13px]">{{ label }}</dt>
            <dd class="text-sm font-semibold tracking-tight tabular-nums sm:text-2xl"><bdi>{{ money(invoices.reduce((sum, invoice) => sum + invoice.total, 0), state.appearance.language) }}</bdi></dd>
            <dd class="text-xs text-muted-foreground">{{ t(countKey(invoices.length, "1 invoice", "{count} invoices"), { count: count(invoices.length, state.appearance.language) }) }}</dd>
          </div>
      </dl>
    </Card>
    <DataTable
      :label="t('Invoices')"
      :data="rows"
      :columns="columns"
      :selectable="false"
      :search="q.get('q') ?? ''"
      @search-change="(value: string) => router.setQuery({ q: value, page: null })"
      :filters="{ status: q.get('status')?.split(',').filter((value) => Object.hasOwn(statusLabels, value)) ?? [] }"
      @filters-change="(filters: DataTableFilterValues) => router.setQuery({ status: filters.status?.join(',') ?? null, page: null })"
      :sort="sort"
      @sort-change="(value: DataTableSort | null) => router.setQuery({ sort: value ? `${value.direction === 'descending' ? '-' : ''}${value.id}` : null, page: null })"
      :page="Math.max(1, Number(q.get('page')) || 1)"
      @page-change="(value: number) => router.setQuery({ page: value > 1 ? String(value) : null })"
      :hidden-columns="q.get('hidden')?.split(',') ?? []"
      @hidden-columns-change="(value: string[]) => router.setQuery({ hidden: value.join(',') })"
      :page-size="[10, 25, 50].includes(Number(q.get('size'))) ? Number(q.get('size')) : 10"
      @page-size-change="(value: number) => router.setQuery({ size: value === 10 ? null : String(value), page: null })"
      :page-sizes="[10, 25, 50]"
    >
      <DataTableToolbar :search-placeholder="t('Search invoices or clients')" />
      <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="t('No matching invoices')" :empty-description="t('Try a different search or clear the status filter.')" />
      <DataTableFooter :label="t('invoices')" />
    </DataTable>
  </div>
</template>
