<script setup lang="ts">
/* Payouts are worked out from the store's orders, so refunds come off the next payout. */
import { Download } from "@lucide/vue"
import { computed, h } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"
import { DataTable, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "@/components/keyframery/data-table"
import { MenuItem } from "@/components/keyframery/menu"

import { NOW, type Payout } from "../data"
import { day, money, plural } from "../format"
import { icon, InlineLink, pageStack, PageHeader, textNodes } from "../kit"
import { useRouter } from "../router"
import { payoutsOf, useStore } from "../store"
import BalanceCell from "./BalanceCell.vue"
import PayoutBadge from "./PayoutBadge.vue"
import { exportPayouts, longDay, payments, PAYOUT_STATUS } from "./payout-data"

defineOptions({ inheritAttrs: false })
type Row = Payout & { payments: number }
const { state, toaster } = useStore()
const router = useRouter()
const list = computed(() => payoutsOf(state))
const rows = computed<Row[]>(() => list.value.map((payout) => ({ ...payout, payments: payments(payout) })))
const next = computed(() => list.value.find((payout) => payout.status === "scheduled"))
const moving = computed(() => list.value.find((payout) => payout.status === "in_transit"))
const month = new Date(NOW).toISOString().slice(0, 7)
const monthName = new Date(NOW).toLocaleString("en-IE", { month: "long", timeZone: "UTC" })
const thisMonth = computed(() => list.value.filter((payout) => payout.status === "paid" && payout.arrivesAt.startsWith(month)))

const columns: DataTableColumnDef<Row>[] = [
  {
    id: "date",
    header: "Date",
    accessor: (payout) => payout.initiatedAt,
    hideable: false,
    sticky: true,
    cell: (payout) =>
      h(InlineLink, { to: `/payouts/${payout.id}`, label: `Payout of ${day(payout.initiatedAt)}`, class: "tabular-nums" }, () => longDay(payout.initiatedAt)),
  },
  {
    id: "status",
    header: "Status",
    accessor: (payout) => PAYOUT_STATUS[payout.status].label,
    filter: { options: Object.values(PAYOUT_STATUS).map(({ label }) => ({ value: label })) },
    cell: (payout) => h(PayoutBadge, { status: payout.status }),
  },
  { id: "arrives", header: "Arrives", accessor: (payout) => payout.arrivesAt, hideBelow: "md", cell: (payout) => h("span", { class: "text-muted-foreground tabular-nums" }, longDay(payout.arrivesAt)) },
  { id: "bank", header: "Bank", accessor: (payout) => payout.bank, sortable: false, hideBelow: "lg", cell: (payout) => h("span", { class: "text-muted-foreground" }, payout.bank) },
  { id: "payments", header: "Payments", accessor: (payout) => payout.payments, align: "end", hideBelow: "lg", cell: (payout) => h("span", { class: "tabular-nums" }, payout.payments) },
  {
    id: "fees",
    header: "Fees",
    accessor: (payout) => payout.fees,
    align: "end",
    hideBelow: "md",
    cell: (payout) => h("span", { class: "text-muted-foreground tabular-nums" }, textNodes("−", money(payout.fees))),
  },
  { id: "amount", header: "Amount", accessor: (payout) => payout.amount, align: "end", cell: (payout) => h("span", { class: "font-medium tabular-nums" }, money(payout.amount)) },
]

const sort = computed<DataTableSort>(() => {
  const param = router.query.get("sort")
  return param
    ? { id: param.replace(/^-/, ""), direction: param.startsWith("-") ? "descending" : "ascending" }
    : { id: "date", direction: "descending" }
})
const filters = computed(() => ({ status: router.query.get("status")?.split(",").filter(Boolean) ?? [] }))
const page = computed(() => Math.max(1, Number(router.query.get("page") ?? 1) || 1))

function setFilters(value: DataTableFilterValues) {
  router.setQuery({ status: value.status?.length ? value.status.join(",") : null, page: null }, { replace: true })
}

function setSort(value: DataTableSort) {
  const next = value && !(value.id === "date" && value.direction === "descending") ? `${value.direction === "descending" ? "-" : ""}${value.id}` : null
  router.setQuery({ sort: next, page: null }, { replace: true })
}

function setPage(value: number) {
  router.setQuery({ page: value > 1 ? String(value) : null }, { replace: true })
}

function download(payout?: Payout) {
  exportPayouts(state, payout ? [payout] : list.value, payout ? payout.id.replace("po-", "") : "all", toaster)
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader
      title="Payouts"
      :description="`Card payments from the online store, paid out every Wednesday and Saturday to ${list[0]?.bank ?? 'your bank'}`"
    >
      <template #actions>
        <Button @click="download()"><Download v-bind="icon" />Export</Button>
      </template>
    </PageHeader>

    <Card class="py-0">
      <CardContent class="grid px-0 sm:grid-cols-3">
        <BalanceCell v-if="next" label="Next payout" :to="`/payouts/${next.id}`" :link-label="`Next payout, ${money(next.amount)}`" :amount="next.amount" big>
          {{ longDay(next.initiatedAt) }}, in the bank {{ longDay(next.arrivesAt) }} · {{ plural(payments(next), "payment") }} so far
        </BalanceCell>
        <BalanceCell v-if="moving" label="On its way" :to="`/payouts/${moving.id}`" :link-label="`Payout on its way, ${money(moving.amount)}`" :amount="moving.amount">
          Sent {{ longDay(moving.initiatedAt) }}, arriving {{ longDay(moving.arrivesAt) }}
        </BalanceCell>
        <BalanceCell :label="`Paid out in ${monthName}`" :amount="thisMonth.reduce((sum, payout) => sum + payout.amount, 0)">
          {{ plural(thisMonth.length, "payout") }} to {{ list[0]?.bank }}
        </BalanceCell>
      </CardContent>
    </Card>

    <DataTable
      label="Payouts"
      :data="rows"
      :columns="columns"
      :get-row-id="(payout) => payout.id"
      :selectable="false"
      search-placeholder="Search payouts"
      :filters="filters"
      :on-filters-change="setFilters"
      :sort="sort"
      :on-sort-change="setSort"
      :page="page"
      :on-page-change="setPage"
      :default-page-size="20"
      :page-sizes="[10, 20, 50]"
      empty-title="No payouts match"
      empty-description="Clear the filter to see every payout."
    >
      <template #row-actions="{ row }">
        <MenuItem value="view" @click="router.navigate(`/payouts/${row.id}`)">View payout</MenuItem>
        <MenuItem value="export" @click="download(row)">Export as CSV</MenuItem>
      </template>
    </DataTable>
  </div>
</template>
