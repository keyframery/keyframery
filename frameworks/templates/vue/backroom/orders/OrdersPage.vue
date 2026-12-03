<script setup lang="ts">
import { computed, h, mergeProps, shallowRef } from "vue"
import { Ban, CircleCheck, CircleDashed, Download, Plus, Printer, Truck } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableBulkAction, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "@/components/keyframery/data-table"
import { MenuItem, MenuSeparator } from "@/components/keyframery/menu"
import type { Order } from "../data"
import { ordersToCsv, storeSlug } from "../export"
import { money, plural, when } from "../format"
import { downloadText, FulfilmentBadge, icon, InlineLink, itemsIn, pageStack, PageHeader, PAYMENT, PaymentBadge, PersonAvatar, textNodes } from "../kit"
import { linkProps, useRouter } from "../router"
import { CHANNEL_LABEL, customerOf, unfulfilledCount, useStore } from "../store"
import FulfilDialog from "./FulfilDialog.vue"
import CancelDialog from "./CancelDialog.vue"

defineOptions({ inheritAttrs: false })

/* ------------------------------------------------------------------ the list */

type Row = Order & { customerName: string; customerEmail: string; avatar?: string }

const FILTER_KEYS = ["payment", "fulfilment", "channel"] as const

const fulfilmentLabel = (o: Order) => (o.status === "cancelled" ? "Cancelled" : o.fulfilment === "unfulfilled" ? "Unfulfilled" : "Fulfilled")

/** A believable tracking number for a bulk fulfilment: An Post's "CE…IE", DHL's ten digits. */
function trackingFor(o: Order) {
  const n = String(o.number * 7919).padStart(9, "0").slice(-9)
  return o.address.country === "Ireland" ? `CE${n}IE` : `${n}${o.number % 10}`
}

const { state, actions, toaster } = useStore()
const router = useRouter()
const q = computed(() => router.query)
const selected = shallowRef<string[]>([])
const fulfilling = shallowRef<Order | null>(null)
const cancelling = shallowRef<Order | null>(null)
const rows = computed<Row[]>(() =>
  [...state.orders].sort((a, b) => b.number - a.number).map((o) => {
    const customer = customerOf(state, o.customerId)
    return { ...o, customerName: customer?.name ?? "Guest", customerEmail: customer?.email ?? "", avatar: customer?.avatar }
  }),
)

const filters = computed(() => Object.fromEntries(FILTER_KEYS.map((key) => [key, q.value.get(key)?.split(",").filter(Boolean) ?? []])))
const sortParam = computed(() => q.value.get("sort"))
const sort = computed(() => sortParam.value ? { id: sortParam.value.replace(/^-/, ""), direction: sortParam.value.startsWith("-") ? ("descending" as const) : ("ascending" as const) } : { id: "number", direction: "descending" as const })
const page = computed(() => Math.max(0, Number(q.value.get("page") ?? 1) - 1))
const columns: DataTableColumnDef<Row>[] = [
  {
    id: "number",
    header: "Order",
    accessor: (o) => `#${o.number}`,
    sortValue: (o) => o.number,
    searchable: true,
    hideable: false,
    sticky: true,
    cell: (o) => h(InlineLink, { to: `/orders/${o.number}`, label: `Order ${o.number}` }, () => textNodes("#", o.number)),
  },
  { id: "date", header: "Date", accessor: (o) => o.createdAt, hideBelow: "md", cell: (o) => h("span", { class: "text-muted-foreground tabular-nums" }, when(o.createdAt)) },
  {
    id: "customer",
    header: "Customer",
    accessor: (o) => `${o.customerName} ${o.customerEmail}`,
    sortValue: (o) => o.customerName,
    searchable: true,
    cell: (o) => h("span", { class: "flex min-w-0 items-center gap-2" }, [
      h(PersonAvatar, { person: { name: o.customerName, avatar: o.avatar } }),
      h("span", { class: "truncate font-medium" }, o.customerName),
    ]),
  },
  {
    id: "channel",
    header: "Channel",
    accessor: (o) => CHANNEL_LABEL[o.channel],
    hideBelow: "lg",
    filter: { options: Object.values(CHANNEL_LABEL).map((value) => ({ value })) },
    cell: (o) => h("span", { class: "text-muted-foreground" }, CHANNEL_LABEL[o.channel]),
  },
  {
    id: "payment",
    header: "Payment",
    accessor: (o) => PAYMENT[o.payment].label,
    filter: { options: Object.values(PAYMENT).map(({ label }) => ({ value: label })) },
    cell: (o) => h(PaymentBadge, { order: o }),
  },
  {
    id: "fulfilment",
    header: "Fulfilment",
    accessor: fulfilmentLabel,
    hideBelow: "sm",
    filter: {
      options: [
        { value: "Unfulfilled", icon: h(CircleDashed, { ...icon }) },
        { value: "Fulfilled", icon: h(CircleCheck, { ...icon }) },
        { value: "Cancelled", icon: h(Ban, { ...icon }) },
      ],
    },
    cell: (o) => h(FulfilmentBadge, { order: o }),
  },
  { id: "items", header: "Items", accessor: itemsIn, align: "end", hideBelow: "lg" },
  { id: "total", header: "Total", accessor: (o) => o.total, align: "end", cell: (o) => h("span", { class: "font-medium tabular-nums" }, money(o.total)) },
]
const exportOrders = (orders: Order[], what: string) => {
  const { text, rows: n } = ordersToCsv(state, orders)
  const name = `${storeSlug(state)}-orders-${what}.csv`
  downloadText(name, text)
  toaster.success(`Exported ${plural(n, "order")}`, { description: name })
}
const pick = (ids: string[]) => state.orders.filter((o) => ids.includes(String(o.number)))
const open = computed(() => unfulfilledCount(state))
const sendableOrders = (ids: string[]) => pick(ids).filter((o) => o.status === "open" && o.fulfilment === "unfulfilled")

function copyOrderNumber(order: Order) {
  void navigator.clipboard?.writeText(`#${order.number}`)
  toaster.success(`Copied #${order.number}`)
}

function fulfilOrders(ids: string[]) {
  sendableOrders(ids).forEach((order) => {
    actions.fulfilOrder(order.number, {
      carrier: order.address.country === "Ireland" ? "An Post" : "DHL",
      tracking: trackingFor(order),
      notify: true,
    })
  })
  selected.value = []
}

function setFilters(next: DataTableFilterValues) {
  const values = Object.fromEntries(FILTER_KEYS.map((key) => [key, next[key]?.length ? next[key].join(",") : null]))
  router.setQuery({ ...values, page: null }, { replace: true })
}

function setSort(next: DataTableSort | null | undefined) {
  const isDefault = next?.id === "number" && next.direction === "descending"
  const value = next && !isDefault ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null
  router.setQuery({ sort: value, page: null }, { replace: true })
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Orders">
      <template #description>
        {{ plural(state.orders.length, "order") }} in the last six months · <span class="tabular-nums">{{ open }}</span> waiting to be sent
      </template>
      <template #actions>
        <Button @click='() => exportOrders(state.orders, "all")'>
          <Download v-bind="icon" />
          Export
        </Button>
        <Button v-if='router.exists("/orders/new")' variant="primary">
          <template #render="{ props: partProps, children }">
            <a v-bind='mergeProps(partProps, linkProps(router, "/orders/new"))'><component :is="children" /></a>
          </template>
          <Plus v-bind="icon" />
          Create order
        </Button>
      </template>
    </PageHeader>
    <DataTable
      label="Orders"
      :data="rows"
      :columns="columns"
      :get-row-id="(o: Row) => String(o.number)"
      selectable
      search-placeholder="Search by order, name or email"
      :search='q.get("q") ?? ""'
      @search-change="(next: string) => router.setQuery({ q: next || null, page: null }, { replace: true })"
      :filters="filters"
      @filters-change="setFilters"
      :sort="sort"
      @sort-change="setSort"
      :page="page"
      @page-change="(next: number) => router.setQuery({ page: next ? String(next + 1) : null }, { replace: true })"
      :default-page-size="20"
      :page-sizes="[10, 20, 50, 100]"
      v-model:selected="selected"
      empty-title="No orders match"
      empty-description="Try another search, or clear the filters."
    >
      <template #row-actions="{ row: o }">
        <MenuItem value="view" @select="router.navigate(`/orders/${o.number}`)">View order</MenuItem>
        <MenuItem value="fulfil" :disabled='o.status === "cancelled" || o.fulfilment === "fulfilled"' @select="fulfilling = o">Fulfil order</MenuItem>
        <MenuItem value="copy" @select="copyOrderNumber(o)">Copy order number</MenuItem>
        <MenuSeparator />
        <MenuItem value="cancel" destructive :disabled='o.status === "cancelled"' @select="cancelling = o">Cancel order</MenuItem>
      </template>
      <template #bulk-actions="{ selected: ids }">
        <DataTableBulkAction
          :label='sendableOrders(ids).length ? `Fulfil ${sendableOrders(ids).length}` : "Fulfil"'
          :disabled="!sendableOrders(ids).length"
          @click="fulfilOrders(ids)"
        >
          <template #icon>
            <Truck v-bind="icon" />
          </template>
        </DataTableBulkAction>
        <DataTableBulkAction v-if='router.exists("/orders/packing-slips")' label="Packing slips" @click='() => router.navigate(`/orders/packing-slips?orders=${pick(ids).map((o) => o.number).sort((a, b) => a - b).join(",")}`)'>
          <template #icon>
            <Printer v-bind="icon" />
          </template>
        </DataTableBulkAction>
        <DataTableBulkAction label="Export" @click="() => exportOrders(pick(ids), `${pick(ids).length}-selected`)">
          <template #icon>
            <Download v-bind="icon" />
          </template>
        </DataTableBulkAction>
      </template>
    </DataTable>
    <FulfilDialog :order="fulfilling" @close="fulfilling = null" />
    <CancelDialog :order="cancelling" @close="cancelling = null" />
  </div>
</template>
