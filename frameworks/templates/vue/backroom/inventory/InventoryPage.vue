<script setup lang="ts">
/* Inventory: one row per variant, with stock, committed orders, incoming shipments and alerts. */
import { computed, h, ref } from "vue"

import { DataTable, type DataTableColumnDef, type DataTableFilterValues } from "@/components/keyframery/data-table"
import { MenuItem, MenuSeparator } from "@/components/keyframery/menu"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { cn } from "@/lib/utils"

import { count, day, plural } from "../format"
import { FINISHES, SIZES, type Row, type Show } from "../inventory"
import { InlineLink, pageStack, PageHeader, PrintPhoto } from "../kit"
import { useRouter } from "../router"
import { committedUnits, lowStockAt, stockLevel, useStore } from "../store"
import AdjustStock from "./AdjustStock.vue"
import AlertDialog from "./AlertDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const router = useRouter()
const show = computed<Show>(() => {
  const v = router.query.get("show")
  return v === "low" || v === "out" ? v : "all"
})
const adjusting = ref<string | null>(null)
const alerting = ref<Row | null>(null)

const all = computed<Row[]>(() => {
  const committed = committedUnits(state)
  return state.products.flatMap((product) =>
    product.variants.map((variant) => {
      const incoming = state.incoming.filter((i) => i.variantId === variant.id)
      return {
        id: variant.id,
        product,
        variant,
        title: `${variant.size} cm · ${variant.finish}`,
        available: variant.stock,
        committed: committed.get(variant.id) ?? 0,
        incoming,
        incomingUnits: incoming.reduce((n, i) => n + i.quantity, 0),
        alertAt: lowStockAt(state, variant),
        ownAlert: variant.lowStockAt !== undefined,
        level: stockLevel(state, variant),
      }
    }),
  )
})
const counts = computed(() => ({ low: all.value.filter((r) => r.level === "low").length, out: all.value.filter((r) => r.level === "out").length }))
const rows = computed(() => show.value === "all" ? all.value : all.value.filter((r) => r.level === show.value))

/* Keep the product filter in the address by id, so a renamed print still matches. */
const filters = computed(() => {
  const q = router.query
  const productIds = q.get("product")?.split(",").filter(Boolean) ?? []
  return {
    product: productIds.map((id) => state.products.find((p) => p.id === id)?.name).filter((n): n is string => !!n),
    size: q.get("size")?.split(",").filter(Boolean) ?? [],
    finish: q.get("finish")?.split(",").filter(Boolean) ?? [],
  }
})
const page = computed(() => Math.max(1, Number(router.query.get("page") ?? 1) || 1))

const columns = computed<DataTableColumnDef<Row>[]>(() => [
  {
    id: "product",
    header: "Print",
    searchable: true,
    hideable: false,
    sticky: true,
    accessor: (r) => r.product.name,
    sortValue: (r) => `${r.product.name} ${SIZES.indexOf(r.variant.size)}${FINISHES.indexOf(r.variant.finish)}`,
    filter: { options: state.products.map((p) => ({ value: p.name })) },
    cell: (r) => h("span", { class: "flex min-w-0 items-center gap-3" }, [
      h(PrintPhoto, { src: r.product.photo, class: "size-[calc(var(--br-row-tall,3.5rem)-1rem)]" }),
      h("span", { class: "flex min-w-0 flex-col gap-0.5" }, [
        h(InlineLink, { to: `/products/${r.product.id}`, class: "max-w-full self-start truncate" }, () => r.product.name),
        h("span", { class: "truncate text-[12px] text-muted-foreground @min-[52rem]/data-table:hidden" }, r.title),
      ]),
    ]),
  },
  { id: "size", header: "Size", accessor: (r) => r.variant.size, hideBelow: "lg", filter: { options: SIZES.map((value) => ({ value })) }, cell: (r) => h("span", { class: "text-muted-foreground" }, `${r.variant.size} cm`) },
  { id: "finish", header: "Frame", accessor: (r) => r.variant.finish, hideBelow: "lg", filter: { title: "Frame", options: FINISHES.map((value) => ({ value })) }, cell: (r) => h("span", { class: "text-muted-foreground" }, r.variant.finish) },
  { id: "sku", header: "SKU", accessor: (r) => r.variant.sku, searchable: true, sortable: false, hideBelow: "md", cell: (r) => h("span", { class: "font-mono text-[12px] text-muted-foreground" }, r.variant.sku) },
  {
    id: "available",
    header: "Available",
    accessor: (r) => r.available,
    align: "end",
    hideable: false,
    cell: (r) => h(AdjustStock, {
      row: r,
      open: adjusting.value === r.id,
      "onUpdate:open": (open: boolean) => { adjusting.value = open ? r.id : null },
    }),
  },
  {
    id: "committed",
    header: "Committed",
    accessor: (r) => r.committed,
    align: "end",
    hideBelow: "sm",
    cell: (r) => h("span", { class: cn("tabular-nums", !r.committed && "text-muted-foreground") }, count(r.committed)),
  },
  {
    id: "incoming",
    header: "Incoming",
    accessor: (r) => r.incomingUnits,
    align: "end",
    hideBelow: "md",
    cell: (r) => r.incomingUnits
      ? h("span", { class: "flex flex-col items-end gap-0.5" }, [
        h("span", { class: "tabular-nums" }, count(r.incomingUnits)),
        h("span", { class: "text-[12px] text-muted-foreground tabular-nums" }, day(r.incoming[0].expected)),
      ])
      : h("span", { class: "text-muted-foreground tabular-nums" }, "0"),
  },
  {
    id: "alert",
    header: "Low at",
    accessor: (r) => r.alertAt,
    align: "end",
    hideBelow: "lg",
    cell: (r) => h("span", {
      class: cn("tabular-nums", !r.ownAlert && "text-muted-foreground"),
      title: r.ownAlert ? "Its own level" : "The store's setting",
    }, [count(r.alertAt), h("span", { class: "sr-only" }, r.ownAlert ? ", its own level" : ", the store's setting")]),
  },
])

function setShow(next: string | null) {
  if (next) router.setQuery({ show: next === "all" ? null : next, page: null }, { replace: true })
}

function setFilters(next: DataTableFilterValues) {
  router.setQuery({
    product: next.product?.length ? state.products.filter((p) => next.product.includes(p.name)).map((p) => p.id).join(",") : null,
    size: next.size?.length ? next.size.join(",") : null,
    finish: next.finish?.length ? next.finish.join(",") : null,
    page: null,
  }, { replace: true })
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Inventory">
      <template #description>
        {{ plural(all.length, "variant") }} across {{ plural(state.products.length, "print") }} ·
        <span class="tabular-nums">{{ counts.low }}</span> running low,
        <span class="tabular-nums">{{ counts.out }}</span> out of stock
      </template>
    </PageHeader>

    <DataTable
      label="Inventory"
      class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
      :data="rows"
      :columns="columns"
      :get-row-id="(r) => r.id"
      :selectable="false"
      search-placeholder="Search prints or SKUs"
      :search="router.query.get('q') ?? ''"
      :on-search-change="(next: string) => router.setQuery({ q: next || null, page: null }, { replace: true })"
      :filters="filters"
      :on-filters-change="setFilters"
      :default-sort="{ id: 'product', direction: 'ascending' }"
      :page="page"
      :on-page-change="(next: number) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })"
      :default-page-size="20"
      :page-sizes="[20, 50, 100]"
      :empty-title="show === 'out' ? 'Nothing is out of stock' : show === 'low' ? 'Nothing is running low' : 'No variants match'"
      :empty-description="show === 'all' ? 'Try another search, or clear the filters.' : 'Every variant here has more than its low-stock level.'"
    >
      <template #toolbar>
        <SegmentedControl aria-label="Show" :value="show" @value-change="setShow" class="[--segmented-control-height:1.5rem]">
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          <SegmentedControlItem value="low">
            Low <span class="text-muted-foreground tabular-nums">{{ counts.low }}</span>
          </SegmentedControlItem>
          <SegmentedControlItem value="out">
            Out of stock <span class="text-muted-foreground tabular-nums">{{ counts.out }}</span>
          </SegmentedControlItem>
        </SegmentedControl>
      </template>
      <template #row-actions="{ row }">
        <MenuItem value="adjust" @click="adjusting = row.id">Adjust stock</MenuItem>
        <MenuItem v-for="i in row.incoming" :key="i.id" :value="`receive-${i.id}`" @click="actions.receiveIncoming(i.id)">
          Receive {{ i.quantity }} due {{ day(i.expected) }}
        </MenuItem>
        <MenuItem value="alert" @click="alerting = row">Set low-stock level</MenuItem>
        <MenuSeparator />
        <MenuItem value="product" @click="router.navigate(`/products/${row.product.id}`)">View product</MenuItem>
      </template>
    </DataTable>
    <AlertDialog :row="alerting" @close="alerting = null" />
  </div>
</template>
