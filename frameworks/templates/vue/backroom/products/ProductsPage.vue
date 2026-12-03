<script setup lang="ts">
import { computed, h, mergeProps, shallowRef } from "vue"
import { Archive, CircleDot, Plus } from "@lucide/vue"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem, MenuSeparator } from "@/components/keyframery/menu"
import { type Collection, type Product, type ProductStatus } from "../data"
import { count, moneyWhole, plural } from "../format"
import { icon, InlineLink, pageStack, PageHeader, PRODUCT_STATUS, PrintPhoto, stockOf } from "../kit"
import { linkProps, useRouter } from "../router"
import { stockLevel, useStore } from "../store"

import { useUnitsSold } from "./units-sold"

defineOptions({ inheritAttrs: false })

const COLLECTIONS: Collection[] = ["Coast", "Walks", "Places", "Kitchen"]

/* ------------------------------------------------------------------ the list */

type Row = Product & { stock: number; low: number; sold: number; from: number; to: number }

const { state, actions } = useStore()
const router = useRouter()
const sold = useUnitsSold()
const selected = shallowRef<string[]>([])
const rows = computed<Row[]>(() =>
  state.products.map((p) => {
    const prices = p.variants.map((v) => v.price)
    return {
      ...p,
      stock: stockOf(p),
      low: p.variants.filter((v) => stockLevel(state, v) !== "ok").length,
      sold: sold.value.get(p.id) ?? 0,
      from: Math.min(...prices),
      to: Math.max(...prices),
    }
  }),
)
const columns: DataTableColumnDef<Row>[] = [
  {
    id: "name",
    header: "Print",
    searchable: true,
    hideable: false,
    sticky: true,
    accessor: (p) => `${p.name} ${p.handle}`,
    sortValue: (p) => p.name,
    cell: (p) => h("span", { class: "flex min-w-0 items-center gap-3" }, [
      h(PrintPhoto, { src: p.photo, class: "size-[calc(var(--br-row-tall,3.5rem)-1rem)]" }),
      h("span", { class: "flex min-w-0 flex-col gap-0.5" }, [
        h(InlineLink, { to: `/products/${p.id}`, class: "self-start" }, () => p.name),
        h("span", { class: "text-[12px] text-muted-foreground" }, plural(p.variants.length, "variant")),
      ]),
    ]),
  },
  {
    id: "status",
    header: "Status",
    accessor: (p) => PRODUCT_STATUS[p.status].label,
    filter: { options: Object.values(PRODUCT_STATUS).map(({ label }) => ({ value: label })) },
    cell: (p) => h(Badge, { variant: PRODUCT_STATUS[p.status].variant }, () => PRODUCT_STATUS[p.status].label),
  },
  { id: "collection", header: "Collection", hideBelow: "md", filter: { options: COLLECTIONS.map((value) => ({ value })) }, cell: (p) => h("span", { class: "text-muted-foreground" }, p.collection) },
  {
    id: "stock",
    header: "Inventory",
    accessor: (p) => p.stock,
    hideBelow: "sm",
    /* The stock figure opens Inventory filtered to this print, where it can be adjusted. */
    cell: (p) => h("span", { class: "flex flex-col items-start gap-0.5" }, [
      h(InlineLink, {
        to: `/inventory?product=${p.id}`,
        label: `${p.name} inventory, ${count(p.stock)} in stock`,
        class: "font-normal tabular-nums",
      }, () => `${count(p.stock)} in stock`),
      p.low > 0 ? h("span", { class: "text-[12px] text-[color:var(--chart-4)]" }, `${plural(p.low, "variant")} running low`) : null,
    ]),
  },
  { id: "sold", header: "Sold, 30 days", accessor: (p) => p.sold, align: "end", hideBelow: "lg", cell: (p) => h("span", { class: "tabular-nums" }, count(p.sold)) },
  {
    id: "price",
    header: "Price",
    accessor: (p) => p.from,
    align: "end",
    cell: (p) => h("span", { class: "tabular-nums" }, `${moneyWhole(p.from)} to ${moneyWhole(p.to)}`),
  },
]
function setStatus(ids: string[], status: ProductStatus) {
  const title = status === "archived" ? "Product archived" : status === "active" ? "Product published" : "Moved to drafts"
  for (const product of state.products) {
    if (ids.includes(product.id) && product.status !== status) actions.updateProduct(product.id, { status }, title)
  }
  selected.value = []
}

const active = computed(() => state.products.filter((p) => p.status === "active").length)
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Products" :description='`${plural(active, "print")} on sale · ${plural(state.products.length - active, "other")} in drafts or archived`'>
      <template #actions v-if='router.exists("/products/new")'>
        <Button variant="primary">
          <template #render="{ props: partProps, children }">
            <a v-bind='mergeProps(partProps, linkProps(router, "/products/new"))'><component :is="children" /></a>
          </template>
          <Plus v-bind="icon" />
          Add product
        </Button>
      </template>
    </PageHeader>
    <DataTable
      label="Products"
      class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
      :data="rows"
      :columns="columns"
      :get-row-id="(p: Row) => p.id"
      selectable
      v-model:selected="selected"
      :default-sort='{ id: "sold", direction: "descending" }'
      :default-page-size="20"
      :page-sizes="[10, 20, 50]"
      search-placeholder="Search prints"
      empty-title="No prints match"
      empty-description="Try another name, or clear the filters."
    >
      <template #row-actions="{ row: p }">
        <MenuItem value="edit" @select="() => router.navigate(`/products/${p.id}`)">Edit</MenuItem>
        <MenuItem v-if='p.status !== "active"' value="publish" @select='() => setStatus([p.id], "active")'>Publish</MenuItem>
        <MenuSeparator />
        <MenuItem v-if='p.status === "archived"' value="restore" @select='() => setStatus([p.id], "draft")'>Restore to drafts</MenuItem>
        <MenuItem v-else value="archive" destructive @select='() => setStatus([p.id], "archived")'>Archive</MenuItem>
      </template>
      <template #bulk-actions="{ selected: ids }">
        <DataTableBulkAction label="Publish" @click='() => setStatus(ids, "active")'>
          <template #icon>
            <CircleDot v-bind="icon" />
          </template>
        </DataTableBulkAction>
        <DataTableBulkAction tone="destructive" label="Archive" @click='() => setStatus(ids, "archived")'>
          <template #icon>
            <Archive v-bind="icon" />
          </template>
        </DataTableBulkAction>
      </template>
    </DataTable>
  </div>
</template>
