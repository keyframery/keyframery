<script setup lang="ts">
import { computed, h } from "vue"

import { Card, CardContent } from "@/components/keyframery/card"
import { DataTable, DataTableContent, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "@/components/keyframery/data-table"

import { subscriptionMrr, type Subscription } from "../data"
import { count, date, money } from "../format"
import { useLanguage } from "../i18n"
import { InlineLink, PageHeader, pageStack } from "../kit"
import { countKey, usePeopleT } from "../people-strings"
import { useRouter } from "../router"
import { useStore } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import StatusBadge from "./StatusBadge.vue"
import { filterKeys, filterOptions, intervals, listPath, pageSizes, portfolioMrr, statuses } from "./subscription-values"

type Row = Subscription & { customer: string; domain: string; plan: string }

const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const readerLanguage = useLanguage()
const { state } = useStore()
const t = usePeopleT()
const router = useRouter()
const query = computed(() => router.query)
const rows = computed(() => state.subscriptions.map((subscription) => {
  const company = state.companies.find((row) => row.id === subscription.companyId)
  return {
    ...subscription,
    customer: company?.name ?? t("Unknown customer"),
    domain: company?.domain ?? "",
    plan: state.plans.find((row) => row.id === subscription.planId)?.name ?? subscription.planId,
  }
}))
const columns = computed<DataTableColumnDef<Row>[]>(() => [
  {
    id: "customer", header: t("Customer"), accessor: (row) => `${row.customer} ${row.domain}`, sortValue: (row) => row.customer,
    searchable: true, hideable: false,
    cell: (row) => h("span", { class: "flex min-w-0 flex-col items-start" }, [
      h(InlineLink, { to: listPath + "/" + row.id, class: "whitespace-normal text-start" }, () => row.customer),
      h("span", { class: "text-xs text-muted-foreground @max-[30rem]/data-table:hidden" }, h("bdi", row.domain)),
      h("span", { class: "text-xs text-muted-foreground @min-[30rem]/data-table:hidden" }, row.plan + " · " + t(intervals[row.interval])),
    ]),
  },
  { id: "plan", header: t("Plan"), accessor: (row) => row.planId, sortValue: (row) => row.plan, hideBelow: "sm", filter: { title: t("Plan"), options: state.plans.map(({ id, name }) => ({ value: id, label: name })) }, cell: (row) => row.plan },
  { id: "status", header: t("Status"), accessor: (row) => row.status, filter: { title: t("Status"), options: filterOptions(statuses, t) }, cell: (row) => h(StatusBadge, { status: row.status }) },
  { id: "interval", header: t("Cycle"), accessor: (row) => row.interval, hideBelow: "lg", filter: { title: t("Cycle"), options: filterOptions(intervals, t) }, cell: (row) => t(intervals[row.interval]) },
  { id: "seats", header: t("Seats"), accessor: (row) => row.seats, align: "end", hideBelow: "lg", cell: (row) => h("bdi", count(row.seats, readerLanguage.value)) },
  {
    id: "renewal", header: t("Renews"), accessor: (row) => row.status === "active" ? row.renewsAt : "",
    hideBelow: "md", cell: (row) => h("bdi", { class: "text-muted-foreground" }, row.status === "active" ? date(row.renewsAt, readerLanguage.value) : "—"),
  },
  {
    id: "mrr", header: t("MRR"), accessor: subscriptionMrr, align: "end",
    cell: (row) => h("bdi", { class: "font-medium tabular-nums" }, money(subscriptionMrr(row), readerLanguage.value)),
  },
])

const requestedSort = computed(() => query.value.get("sort"))
const sortId = computed(() => requestedSort.value?.replace(/^-/, ""))
const size = computed(() => Number(query.value.get("size")))
const metrics = computed(() => {
  const active = rows.value.filter((row) => row.status === "active")
  const trialing = rows.value.filter((row) => row.status === "trialing").length
  const customers = new Set(active.map((row) => row.companyId)).size
  return [
    [t("Monthly recurring revenue"), money(portfolioMrr(rows.value), readerLanguage.value), t("From active subscriptions")],
    [t("Active subscriptions"), count(active.length, readerLanguage.value), t(countKey(customers, "Across 1 customer", "Across {count} customers"), { count: count(customers, readerLanguage.value) })],
    [t("Trials"), count(trialing, readerLanguage.value), t("Currently evaluating Larkspur")],
  ]
})
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Subscriptions')" :description="t('Customer plans, renewals, and recurring revenue.')" />
    <Card class="gap-0 py-0!">
      <CardContent class="px-0">
        <dl class="grid grid-cols-2 sm:grid-cols-3">
          <div v-for="([label, value, detail], index) in metrics" :key="label" :class="index === 0 ? 'col-span-2 border-b border-border px-5 py-4 sm:col-span-1 sm:border-b-0' : 'border-border px-5 py-4 last:border-s sm:border-s'">
              <dt class="text-muted-foreground">{{ label }}</dt>
              <dd :class="`mt-1 font-semibold tracking-tight tabular-nums ${index === 0 ? 'text-2xl' : 'text-xl'}`"><bdi>{{ value }}</bdi></dd>
              <dd class="mt-0.5 text-xs text-muted-foreground">{{ detail }}</dd>
            </div>
        </dl>
      </CardContent>
    </Card>
    <DataTable
      :label="t('Subscriptions')"
      :data="rows"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :selectable="false"
      :search="query.get('q') ?? ''"
      @search-change="(q: string) => router.setQuery({ q, page: null })"
      :filters="Object.fromEntries(filterKeys.map((key) => [key, query.get(key)?.split(',').filter(Boolean) ?? []]))"
      @filters-change="(filters: DataTableFilterValues) => router.setQuery({ ...Object.fromEntries(filterKeys.map((key) => [key, filters[key]?.join(',') || null])), page: null })"
      :sort="sortId && columns.some((column) => column.id === sortId) ? { id: sortId, direction: requestedSort?.startsWith('-') ? 'descending' : 'ascending' } : null"
      @sort-change="(sort: DataTableSort | null) => router.setQuery({ sort: sort ? `${sort.direction === 'descending' ? '-' : ''}${sort.id}` : null, page: null })"
      :hidden-columns="query.get('hide')?.split(',').filter(Boolean) ?? []"
      @hidden-columns-change="(hidden: string[]) => router.setQuery({ hide: hidden.join(',') })"
      :page="Math.max(1, Math.floor(Number(query.get('page')) || 1))"
      @page-change="(page: number) => router.setQuery({ page: page > 1 ? String(page) : null })"
      :page-size="pageSizes.includes(size) ? size : pageSizes[0]"
      :page-sizes="pageSizes"
      @page-size-change="(size: number) => router.setQuery({ size: String(size), page: null })"
    >
      <DataTableToolbar :search-placeholder="t('Search customers')" />
      <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="t('No subscriptions match')" :empty-description="t('Try another customer name or clear the filters.')" />
      <DataTableFooter :label="t('subscriptions')" />
    </DataTable>
  </div>
</template>
