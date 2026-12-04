<script setup lang="ts">
/* Reviews, ratings and replies. Search, filters and sort travel with the address. */
import { Eye, EyeOff } from "@lucide/vue"
import { computed, h, ref } from "vue"

import { DataTable, DataTableBulkAction, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "@/components/keyframery/data-table"
import { MenuItem, MenuSeparator } from "@/components/keyframery/menu"

import type { Review } from "../data"
import { day, plural } from "../format"
import { icon, InlineLink, pageStack, PageHeader, PersonAvatar, PrintPhoto } from "../kit"
import { REVIEW_STATE, starsLabel } from "../reviews"
import { useRouter } from "../router"
import { customerOf, reviewState, type ReviewState, useStore } from "../store"
import ReviewBadge from "./ReviewBadge.vue"
import ReviewSummary from "./ReviewSummary.vue"
import Stars from "./Stars.vue"

type Row = Review & { productName: string; photo: string; variant: string; customerName: string; avatar?: string; state: ReviewState }

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const router = useRouter()
const selected = ref<string[]>([])
const FILTER_KEYS = ["rating", "state"] as const

const rows = computed<Row[]>(() => state.reviews.map((r) => {
  const product = state.products.find((p) => p.id === r.productId)
  const variant = product?.variants.find((v) => v.id === r.variantId)
  const customer = customerOf(state, r.customerId)
  return {
    ...r,
    productName: product?.name ?? "Removed print",
    photo: product?.photo ?? "",
    variant: variant ? `${variant.size} cm · ${variant.finish}` : "",
    customerName: customer?.name ?? "Customer",
    avatar: customer?.avatar,
    state: reviewState(r),
  }
}))

const columns: DataTableColumnDef<Row>[] = [
  {
    id: "product",
    header: "Print",
    searchable: true,
    hideable: false,
    sticky: true,
    accessor: (r) => r.productName,
    cell: (r) => h("span", { class: "flex min-w-0 items-center gap-3" }, [
      r.photo ? h(PrintPhoto, { src: r.photo, class: "size-[calc(var(--br-row-tall,3.5rem)-1rem)]" }) : null,
      h("span", { class: "flex min-w-0 flex-col gap-0.5" }, [
        h("span", { class: "truncate font-medium" }, r.productName),
        h("span", { class: "truncate text-[12px] text-muted-foreground" }, r.variant),
      ]),
    ]),
  },
  {
    id: "rating",
    header: "Rating",
    accessor: (r) => starsLabel(r.rating),
    sortValue: (r) => r.rating,
    filter: { options: [5, 4, 3, 2, 1].map((n) => ({ value: starsLabel(n) })) },
    cell: (r) => h(Stars, { value: r.rating }),
  },
  {
    id: "review",
    header: "Review",
    searchable: true,
    sortable: false,
    accessor: (r) => `${r.title} ${r.body}`,
    cell: (r) => h("span", { class: "flex max-w-[22rem] min-w-[11rem] flex-col gap-0.5" }, [
      h(InlineLink, { to: `/reviews/${r.id}`, class: "max-w-full self-start truncate", label: `Review: ${r.title}` }, () => r.title),
      h("span", { class: "truncate text-[12px] text-muted-foreground" }, r.body),
    ]),
  },
  {
    id: "customer",
    header: "Customer",
    hideBelow: "lg",
    searchable: true,
    accessor: (r) => r.customerName,
    cell: (r) => h("span", { class: "flex min-w-0 items-center gap-2" }, [
      h(PersonAvatar, { person: { name: r.customerName, avatar: r.avatar } }),
      h("span", { class: "truncate" }, r.customerName),
    ]),
  },
  { id: "date", header: "Date", hideBelow: "lg", accessor: (r) => r.createdAt, cell: (r) => h("span", { class: "text-muted-foreground tabular-nums" }, day(r.createdAt)) },
  {
    id: "state",
    header: "Status",
    accessor: (r) => REVIEW_STATE[r.state].label,
    filter: { title: "Status", options: Object.values(REVIEW_STATE).map(({ label }) => ({ value: label })) },
    cell: (r) => h(ReviewBadge, { review: r }),
  },
]

const filters = computed(() => Object.fromEntries(FILTER_KEYS.map((key) => [key, router.query.get(key)?.split(",").filter(Boolean) ?? []])))
const sort = computed<DataTableSort>(() => {
  const param = router.query.get("sort")
  return param ? { id: param.replace(/^-/, ""), direction: param.startsWith("-") ? "descending" : "ascending" } : { id: "date", direction: "descending" }
})
const page = computed(() => Math.max(1, Number(router.query.get("page") ?? 1) || 1))
const waiting = computed(() => rows.value.filter((r) => r.state === "needs_reply").length)

function setFilters(next: DataTableFilterValues) {
  router.setQuery({ ...Object.fromEntries(FILTER_KEYS.map((key) => [key, next[key]?.length ? next[key].join(",") : null])), page: null }, { replace: true })
}

function setSort(next: DataTableSort | null) {
  router.setQuery({ sort: next && !(next.id === "date" && next.direction === "descending") ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null }, { replace: true })
}

function setStatus(ids: string[], status: Review["status"]) {
  for (const r of state.reviews) if (ids.includes(r.id) && r.status !== status) actions.setReviewStatus(r.id, status)
  selected.value = []
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Reviews">
      <template #description>
        {{ plural(state.reviews.length, "review") }} from customers after delivery · <span class="tabular-nums">{{ waiting }}</span> waiting for a reply
      </template>
    </PageHeader>
    <ReviewSummary @stars="(n) => router.setQuery({ rating: starsLabel(n), page: null }, { replace: true })" />
    <DataTable
      label="Reviews"
      class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
      :data="rows"
      :columns="columns"
      :get-row-id="(r) => r.id"
      selectable
      v-model:selected="selected"
      search-placeholder="Search reviews"
      :search="router.query.get('q') ?? ''"
      :on-search-change="(next: string) => router.setQuery({ q: next || null, page: null }, { replace: true })"
      :filters="filters"
      :on-filters-change="setFilters"
      :sort="sort"
      :on-sort-change="setSort"
      :page="page"
      :on-page-change="(next: number) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })"
      :default-page-size="20"
      :page-sizes="[10, 20, 50]"
      empty-title="No reviews match"
      empty-description="Try another search, or clear the filters."
    >
      <template #row-actions="{ row }">
        <MenuItem value="view" @click="router.navigate(`/reviews/${row.id}`)">View review</MenuItem>
        <MenuItem value="reply" @click="router.navigate(`/reviews/${row.id}?reply=1`)">{{ row.reply ? "Edit reply" : "Reply" }}</MenuItem>
        <MenuSeparator />
        <MenuItem v-if="row.status === 'hidden'" value="publish" @click="setStatus([row.id], 'published')">Publish</MenuItem>
        <MenuItem v-else value="hide" data-agent-confirm="Hides a customer's review from the shop" @click="setStatus([row.id], 'hidden')">
          Hide from the shop
        </MenuItem>
      </template>
      <template #bulk-actions="{ selected: ids }">
        <DataTableBulkAction label="Publish" @click="setStatus(ids, 'published')">
          <template #icon><Eye v-bind="icon" /></template>
        </DataTableBulkAction>
        <DataTableBulkAction label="Hide" data-agent-confirm="Hides customers' reviews from the shop" @click="setStatus(ids, 'hidden')">
          <template #icon><EyeOff v-bind="icon" /></template>
        </DataTableBulkAction>
      </template>
    </DataTable>
  </div>
</template>
