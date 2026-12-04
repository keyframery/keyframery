<script setup lang="ts">
import { Download, UserPlus } from "@lucide/vue"
import { computed, h, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem } from "@/components/keyframery/menu"

import { historyOf, type Row } from "../customers"
import { ago, count, moneyWhole, plural } from "../format"
import { csvCell, downloadText, icon, InlineLink, pageStack, PageHeader, PersonAvatar } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import CustomerDialog from "./CustomerDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, toaster } = useStore()
const router = useRouter()
const selected = ref<string[]>([])
const adding = ref(false)

const rows = computed<Row[]>(() => state.customers.map((c) => {
  const history = historyOf(state.orders, c.id)
  return { ...c, orderCount: history.count, spent: history.spent, last: history.last, kind: c.company ? "Wholesale" : "Retail" }
}))
const tags = computed(() => [...new Set(state.customers.flatMap((c) => c.tags))].sort())

const columns = computed<DataTableColumnDef<Row>[]>(() => [
  {
    id: "name",
    header: "Customer",
    accessor: (c) => `${c.name} ${c.email} ${c.company ?? ""}`,
    sortValue: (c) => c.name,
    searchable: true,
    hideable: false,
    sticky: true,
    cell: (c) => h("span", { class: "flex min-w-0 items-center gap-2.5" }, [
      h(PersonAvatar, { person: c, size: "md" }),
      h("span", { class: "flex min-w-0 flex-col gap-0.5" }, [
        h(InlineLink, { to: `/customers/${c.id}`, class: "h-6 self-start" }, () => c.name),
        h("span", { class: "truncate text-[12px] text-muted-foreground" }, c.company ?? c.email),
      ]),
    ]),
  },
  { id: "kind", header: "Type", hideBelow: "lg", filter: { options: [{ value: "Retail" }, { value: "Wholesale" }] }, cell: (c) => h("span", { class: "text-muted-foreground" }, c.kind) },
  { id: "location", header: "Location", accessor: (c) => `${c.address.city}, ${c.address.country}`, hideBelow: "md", cell: (c) => h("span", { class: "text-muted-foreground" }, `${c.address.city}, ${c.address.country}`) },
  {
    id: "tags",
    header: "Tags",
    accessor: (c) => c.tags,
    hideBelow: "lg",
    filter: { options: tags.value.map((value) => ({ value })) },
    cell: (c) => h("span", { class: "flex flex-wrap gap-1" }, c.tags.map((t) => h(Badge, { key: t, variant: "outline" }, () => t))),
  },
  {
    id: "marketing",
    header: "Email",
    accessor: (c) => c.marketing ? "Subscribed" : "Not subscribed",
    hideBelow: "lg",
    filter: { title: "Email consent", options: [{ value: "Subscribed" }, { value: "Not subscribed" }] },
    cell: (c) => h("span", { class: c.marketing ? "" : "text-muted-foreground" }, c.marketing ? "Subscribed" : "No"),
  },
  { id: "orders", header: "Orders", accessor: (c) => c.orderCount, align: "end", cell: (c) => h("span", { class: "tabular-nums" }, count(c.orderCount)) },
  { id: "spent", header: "Spent", accessor: (c) => c.spent, align: "end", cell: (c) => h("span", { class: "font-medium tabular-nums" }, moneyWhole(c.spent)) },
  { id: "last", header: "Last order", accessor: (c) => c.last ?? "", hideBelow: "sm", cell: (c) => h("span", { class: "text-muted-foreground tabular-nums" }, c.last ? ago(c.last) : "None yet") },
])

function exportCustomers(list: Row[]) {
  const header = ["Name", "Email", "Phone", "Company", "City", "Country", "Tags", "Email consent", "Orders", "Spent (EUR)", "Customer since"]
  const lines = list.map((c) => [c.name, c.email, c.phone ?? "", c.company ?? "", c.address.city, c.address.country, c.tags.join("; "), c.marketing ? "Yes" : "No", c.orderCount, (c.spent / 100).toFixed(2), c.createdAt.slice(0, 10)])
  const name = `customers-${list.length}.csv`
  downloadText(name, [header, ...lines].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
  toaster.success(`Exported ${plural(list.length, "customer")}`, { description: name })
}

function copyEmail(email: string) {
  void navigator.clipboard?.writeText(email)
  toaster.success("Email copied", { description: email })
}

const wholesale = computed(() => state.customers.filter((c) => c.company).length)
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Customers" :description="`${plural(state.customers.length, 'customer')} · ${count(wholesale)} shops and galleries buy wholesale`">
      <template #actions>
        <Button @click="exportCustomers(rows)">
          <Download v-bind="icon" />
          Export
        </Button>
        <Button variant="primary" @click="adding = true">
          <UserPlus v-bind="icon" />
          Add customer
        </Button>
      </template>
    </PageHeader>
    <DataTable
      label="Customers"
      class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
      :data="rows"
      :columns="columns"
      :get-row-id="(customer) => customer.id"
      selectable
      v-model:selected="selected"
      :default-sort="{ id: 'spent', direction: 'descending' }"
      :default-page-size="20"
      :page-sizes="[10, 20, 50, 100]"
      search-placeholder="Search by name, email or shop"
      empty-title="No customers match"
      empty-description="Try another name, or clear the filters."
    >
      <template #row-actions="{ row }">
        <MenuItem value="view" @click="router.navigate(`/customers/${row.id}`)">View customer</MenuItem>
        <MenuItem v-if="router.exists('/orders/new')" value="order" @click="router.navigate(`/orders/new?customer=${row.id}`)">
          Create order
        </MenuItem>
        <MenuItem value="copy" @click="copyEmail(row.email)">Copy email</MenuItem>
      </template>
      <template #bulk-actions="{ selected: ids }">
        <DataTableBulkAction label="Export" @click="exportCustomers(rows.filter((r) => ids.includes(r.id)))">
          <template #icon><Download v-bind="icon" /></template>
        </DataTableBulkAction>
      </template>
    </DataTable>
    <CustomerDialog :open="adding" @close="adding = false" />
  </div>
</template>
