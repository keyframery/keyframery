<script lang="ts">
  import { Eye, EyeOff } from "@lucide/svelte"
  import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem, MenuSeparator } from "$lib/components/keyframery/menu"
  import type { Review } from "./data"
  import { day, plural } from "./format"
  import { icon as iconProps, InlineLink, pageStack, PageHeader, PersonAvatar, PrintPhoto } from "./kit"
  import { useRouter } from "./router.svelte"
  import { customerOf, reviewState, type ReviewState, useStore } from "./store.svelte"
  import ReviewBadge from "./review-badge.svelte"
  import ReviewSummary from "./review-summary.svelte"
  import Stars from "./review-stars.svelte"
  import { REVIEW_STATE, starsLabel } from "./review-format"

  type Row = Review & { productName: string; photo: string; variant: string; customerName: string; avatar?: string; state: ReviewState }

  const FILTER_KEYS = ["rating", "state"] as const
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  let currentState = $derived(store.state)
  let q = $derived(router.query)
  let selected = $state.raw<string[]>([])

  let rows: Row[] = $derived(currentState.reviews.map((r) => {
    const product = currentState.products.find((p) => p.id === r.productId)
    const variant = product?.variants.find((v) => v.id === r.variantId)
    const customer = customerOf(currentState, r.customerId)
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
      cell: productCell,
    },
    {
      id: "rating",
      header: "Rating",
      accessor: (r) => starsLabel(r.rating),
      sortValue: (r) => r.rating,
      filter: { options: [5, 4, 3, 2, 1].map((n) => ({ value: starsLabel(n) })) },
      cell: ratingCell,
    },
    {
      id: "review",
      header: "Review",
      searchable: true,
      sortable: false,
      accessor: (r) => `${r.title} ${r.body}`,
      cell: reviewCell,
    },
    {
      id: "customer",
      header: "Customer",
      hideBelow: "lg",
      searchable: true,
      accessor: (r) => r.customerName,
      cell: customerCell,
    },
    { id: "date", header: "Date", hideBelow: "lg", accessor: (r) => r.createdAt, cell: dateCell },
    {
      id: "state",
      header: "Status",
      accessor: (r) => REVIEW_STATE[r.state].label,
      filter: { title: "Status", options: Object.values(REVIEW_STATE).map(({ label }) => ({ value: label })) },
      cell: stateCell,
    },
  ]

  let filters = $derived(Object.fromEntries(FILTER_KEYS.map((key) => [key, q.get(key)?.split(",").filter(Boolean) ?? []])))
  let sortParam = $derived(q.get("sort"))
  let sort = $derived(sortParam
    ? { id: sortParam.replace(/^-/, ""), direction: sortParam.startsWith("-") ? "descending" as const : "ascending" as const }
    : { id: "date", direction: "descending" as const })
  let page = $derived(Math.max(1, Number(q.get("page") ?? 1) || 1))
  let waiting = $derived(rows.filter((r) => r.state === "needs_reply").length)

  function setSelected(ids: string[]) {
    selected = ids
  }

  function setStatus(ids: string[], status: Review["status"]) {
    for (const r of currentState.reviews) if (ids.includes(r.id) && r.status !== status) actions.setReviewStatus(r.id, status)
    selected = []
  }
</script>

{#snippet productCell(r: Row)}
  <span class="flex min-w-0 items-center gap-3">
    {#if r.photo}
      <PrintPhoto src={r.photo} class="size-[calc(var(--br-row-tall,3.5rem)-1rem)]" />
    {/if}
    <span class="flex min-w-0 flex-col gap-0.5">
      <span class="truncate font-medium">{r.productName}</span>
      <span class="truncate text-[12px] text-muted-foreground">{r.variant}</span>
    </span>
  </span>
{/snippet}

{#snippet ratingCell(r: Row)}
  <Stars value={r.rating} />
{/snippet}

{#snippet reviewCell(r: Row)}
  <span class="flex max-w-[22rem] min-w-[11rem] flex-col gap-0.5">
    <InlineLink to={`/reviews/${r.id}`} class="max-w-full self-start truncate" label={`Review: ${r.title}`}>{r.title}</InlineLink>
    <span class="truncate text-[12px] text-muted-foreground">{r.body}</span>
  </span>
{/snippet}

{#snippet customerCell(r: Row)}
  <span class="flex min-w-0 items-center gap-2">
    <PersonAvatar person={{ name: r.customerName, avatar: r.avatar }} />
    <span class="truncate">{r.customerName}</span>
  </span>
{/snippet}

{#snippet dateCell(r: Row)}
  <span class="text-muted-foreground tabular-nums">{day(r.createdAt)}</span>
{/snippet}

{#snippet stateCell(r: Row)}
  <ReviewBadge review={r} />
{/snippet}

<div class={pageStack}>
  <PageHeader title="Reviews">
    {#snippet description()}
      {plural(currentState.reviews.length, "review")} from customers after delivery ·
      <span class="tabular-nums">{waiting}</span>
      waiting for a reply
    {/snippet}
  </PageHeader>
  <ReviewSummary onStars={(n) => router.setQuery({ rating: starsLabel(n), page: null }, { replace: true })} />
  <DataTable
    label="Reviews"
    class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
    data={rows}
    columns={columns}
    getRowId={(r) => r.id}
    selectable
    selected={selected}
    onSelectedChange={setSelected}
    searchPlaceholder="Search reviews"
    search={q.get("q") ?? ""}
    onSearchChange={(next) => router.setQuery({ q: next || null, page: null }, { replace: true })}
    filters={filters}
    onFiltersChange={(next) => router.setQuery({ ...Object.fromEntries(FILTER_KEYS.map((key) => [key, next[key]?.length ? next[key].join(",") : null])), page: null }, { replace: true })}
    sort={sort}
    onSortChange={(next) => router.setQuery({ sort: next && !(next.id === "date" && next.direction === "descending") ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null }, { replace: true })}
    page={page}
    onPageChange={(next) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })}
    defaultPageSize={20}
    pageSizes={[10, 20, 50]}
    emptyTitle="No reviews match"
    emptyDescription="Try another search, or clear the filters."
  >
    {#snippet rowActions(r)}
      <MenuItem value="view" onSelect={() => router.navigate(`/reviews/${r.id}`)}>View review</MenuItem>
      <MenuItem value="reply" onSelect={() => router.navigate(`/reviews/${r.id}?reply=1`)}>{r.reply ? "Edit reply" : "Reply"}</MenuItem>
      <MenuSeparator />
      {#if r.status === "hidden"}
        <MenuItem value="publish" onSelect={() => setStatus([r.id], "published")}>Publish</MenuItem>
      {:else}
        <MenuItem value="hide" onSelect={() => setStatus([r.id], "hidden")} data-agent-confirm="Hides a customer's review from the shop">
          Hide from the shop
        </MenuItem>
      {/if}
    {/snippet}
    {#snippet bulkActions(ids)}
      <DataTableBulkAction label="Publish" onclick={() => setStatus(ids, "published")}>
        {#snippet icon()}
          <Eye {...iconProps} />
        {/snippet}
      </DataTableBulkAction>
      <DataTableBulkAction label="Hide" onclick={() => setStatus(ids, "hidden")} data-agent-confirm="Hides customers' reviews from the shop">
        {#snippet icon()}
          <EyeOff {...iconProps} />
        {/snippet}
      </DataTableBulkAction>
    {/snippet}
  </DataTable>
</div>
