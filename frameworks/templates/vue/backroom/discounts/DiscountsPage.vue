<script setup lang="ts">
/* Create, edit, import, pause and delete discount codes with an audit-friendly confirmation. */
import { Download, FileUp, Pause, Play, Plus, Trash2 } from "@lucide/vue"
import { computed, h, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem, MenuSeparator } from "@/components/keyframery/menu"
import { cn } from "@/lib/utils"

import { describe, type Row, type Status, statusOf, STATUS_BADGE } from "../discounts"
import type { Discount } from "../extras"
import { count, day, plural } from "../format"
import { downloadText, icon, linkLook, pageStack, PageHeader, textNodes } from "../kit"
import { useStore } from "../store"
import DeleteDialog from "./DeleteDialog.vue"
import DiscountSheet from "./DiscountSheet.vue"
import ImportDialog from "./ImportDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, actions, toaster } = useStore()
const selected = ref<string[]>([])
const editing = ref<Discount | "new" | null>(null)
const deleting = ref<string[] | null>(null)
const importing = ref(false)

const rows = computed<Row[]>(() => {
  const fromOrders = new Map<string, number>()
  for (const order of state.orders) {
    if (order.discountCode && order.status !== "cancelled") fromOrders.set(order.discountCode, (fromOrders.get(order.discountCode) ?? 0) + 1)
  }
  return state.discounts.map((d) => {
    const uses = d.used + (fromOrders.get(d.code) ?? 0)
    return { ...d, uses, status: statusOf(d, uses), summary: describe(d) }
  })
})
const columns: DataTableColumnDef<Row>[] = [
  {
    id: "code",
    header: "Code",
    searchable: true,
    hideable: false,
    sticky: true,
    cell: (d) => h(Button, {
      variant: "ghost",
      size: "sm",
      class: cn(linkLook, "font-mono text-[12.5px] tracking-wide"),
      onClick: () => { editing.value = d },
      "aria-label": `Edit ${d.code}`,
    }, () => d.code),
  },
  {
    id: "status",
    header: "Status",
    filter: { options: (["Active", "Scheduled", "Paused", "Expired", "Used up"] as Status[]).map((value) => ({ value })) },
    cell: (d) => h(Badge, { variant: STATUS_BADGE[d.status] }, () => d.status),
  },
  { id: "summary", header: "Discount", searchable: true, cell: (d) => h("span", { class: "text-muted-foreground" }, d.summary) },
  {
    id: "uses",
    header: "Used",
    align: "end",
    accessor: (d) => d.uses,
    cell: (d) => h("span", { class: "tabular-nums" }, [
      count(d.uses),
      d.limit === null ? null : h("span", { class: "text-muted-foreground" }, ` of ${count(d.limit)}`),
    ]),
  },
  {
    id: "dates",
    header: "Runs",
    accessor: (d) => d.startsAt,
    hideBelow: "md",
    cell: (d) => h("span", { class: "text-muted-foreground tabular-nums" }, textNodes(
      day(d.startsAt),
      d.endsAt ? ` to ${day(d.endsAt)}` : ", no end",
    )),
  },
]

function exportCsv() {
  const header = ["code", "kind", "value", "minimum", "applies_to", "starts", "ends", "limit"]
  const lines = state.discounts.map((d) => [d.code, d.kind, d.kind === "amount" ? (d.value / 100).toFixed(2) : d.value, (d.minimum / 100).toFixed(2), d.appliesTo, d.startsAt.slice(0, 10), d.endsAt?.slice(0, 10) ?? "", d.limit ?? ""].join(","))
  downloadText("discounts.csv", [header.join(","), ...lines].join("\r\n") + "\r\n")
  toaster.success(`Exported ${plural(state.discounts.length, "discount")}`, { description: "discounts.csv" })
}

function copyCode(code: string) {
  void navigator.clipboard?.writeText(code)
  toaster.success(`Copied ${code}`)
}

function setPaused(ids: string[], paused: boolean) {
  ids.forEach((id) => actions.setDiscountPaused(id, paused))
  selected.value = []
}

function closeDelete(done: boolean) {
  deleting.value = null
  if (done) selected.value = []
}

const active = computed(() => rows.value.filter((r) => r.status === "Active").length)
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Discounts" :description="`${plural(active, 'code')} running now · ${plural(rows.length - active, 'other')}`">
      <template #actions>
        <Button @click="importing = true">
          <FileUp v-bind="icon" />
          Import
        </Button>
        <Button @click="exportCsv">
          <Download v-bind="icon" />
          Export
        </Button>
        <Button variant="primary" @click="editing = 'new'">
          <Plus v-bind="icon" />
          Create discount
        </Button>
      </template>
    </PageHeader>
    <DataTable
      label="Discounts"
      :data="rows"
      :columns="columns"
      :get-row-id="(d) => d.id"
      selectable
      v-model:selected="selected"
      :default-page-size="20"
      :page-sizes="[10, 20, 50]"
      search-placeholder="Search codes"
      empty-title="No discounts match"
      empty-description="Try another code, or clear the filters."
    >
      <template #row-actions="{ row }">
        <MenuItem value="edit" @click="editing = row">Edit</MenuItem>
        <MenuItem value="copy" @click="copyCode(row.code)">Copy code</MenuItem>
        <MenuItem value="pause" @click="actions.setDiscountPaused(row.id, !row.paused)">{{ row.paused ? "Switch back on" : "Pause" }}</MenuItem>
        <MenuSeparator />
        <MenuItem value="delete" destructive @click="deleting = [row.id]">Delete</MenuItem>
      </template>
      <template #bulk-actions="{ selected: ids }">
        <DataTableBulkAction label="Pause" @click="setPaused(ids, true)"><template #icon><Pause v-bind="icon" /></template></DataTableBulkAction>
        <DataTableBulkAction label="Switch on" @click="setPaused(ids, false)"><template #icon><Play v-bind="icon" /></template></DataTableBulkAction>
        <DataTableBulkAction tone="destructive" label="Delete" @click="deleting = ids"><template #icon><Trash2 v-bind="icon" /></template></DataTableBulkAction>
      </template>
    </DataTable>
    <DiscountSheet :discount="editing" @close="editing = null" />
    <DeleteDialog :ids="deleting" @close="closeDelete" />
    <ImportDialog :open="importing" @close="importing = false" />
  </div>
</template>
