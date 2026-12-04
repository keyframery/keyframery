<script lang="ts">
  import { DataTable, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem, MenuSeparator } from "$lib/components/keyframery/menu"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { cn } from "$lib/utils"

  import type { Finish, Size } from "./data"
  import { count, day, plural } from "./format"
  import type { InventoryRow as Row, Show } from "./inventory"
  import AdjustStock from "./inventory-adjust-stock.svelte"
  import LowStockDialog from "./inventory-low-stock-dialog.svelte"
  import { InlineLink, pageStack, PageHeader, PrintPhoto } from "./kit"
  import { useRouter } from "./router.svelte"
  import { committedUnits, lowStockAt, stockLevel, useStore } from "./store.svelte"

  const SIZES: Size[] = ["30×40", "50×70", "70×100"]
  const FINISHES: Finish[] = ["Unframed", "Oak frame", "Black frame"]

  const store = useStore()
  const { actions } = store
  const router = useRouter()
  const shop = $derived(store.state)
  const q = $derived(router.query)
  const show = $derived<Show>(q.get("show") === "low" ? "low" : q.get("show") === "out" ? "out" : "all")
  let adjusting = $state<string | null>(null)
  let alerting = $state.raw<Row | null>(null)

  const all = $derived.by<Row[]>(() => {
    const committed = committedUnits(shop)
    return shop.products.flatMap((product) =>
      product.variants.map((variant) => {
        const incoming = shop.incoming.filter((i) => i.variantId === variant.id)
        return {
          id: variant.id,
          product,
          variant,
          title: `${variant.size} cm · ${variant.finish}`,
          available: variant.stock,
          committed: committed.get(variant.id) ?? 0,
          incoming,
          incomingUnits: incoming.reduce((n, i) => n + i.quantity, 0),
          alertAt: lowStockAt(shop, variant),
          ownAlert: variant.lowStockAt !== undefined,
          level: stockLevel(shop, variant),
        }
      }),
    )
  })
  const counts = $derived({ low: all.filter((r) => r.level === "low").length, out: all.filter((r) => r.level === "out").length })
  const rows = $derived(show === "all" ? all : all.filter((r) => r.level === show))

  /* The print filter is kept in the address by product id, so a renamed print still matches. */
  const productIds = $derived(q.get("product")?.split(",").filter(Boolean) ?? [])
  const filters = $derived({
    product: productIds.map((id) => shop.products.find((p) => p.id === id)?.name).filter((n): n is string => !!n),
    size: q.get("size")?.split(",").filter(Boolean) ?? [],
    finish: q.get("finish")?.split(",").filter(Boolean) ?? [],
  })
  const page = $derived(Math.max(1, Number(q.get("page") ?? 1) || 1))

  const columns = $derived<DataTableColumnDef<Row>[]>([
    {
      id: "product", header: "Print", searchable: true, hideable: false, sticky: true,
      accessor: (r) => r.product.name,
      sortValue: (r) => `${r.product.name} ${SIZES.indexOf(r.variant.size)}${FINISHES.indexOf(r.variant.finish)}`,
      filter: { options: shop.products.map((p) => ({ value: p.name })) },
      cell: print,
    },
    { id: "size", header: "Size", accessor: (r) => r.variant.size, hideBelow: "lg", filter: { options: SIZES.map((value) => ({ value })) }, cell: size },
    { id: "finish", header: "Frame", accessor: (r) => r.variant.finish, hideBelow: "lg", filter: { title: "Frame", options: FINISHES.map((value) => ({ value })) }, cell: finish },
    { id: "sku", header: "SKU", accessor: (r) => r.variant.sku, searchable: true, sortable: false, hideBelow: "md", cell: sku },
    { id: "available", header: "Available", accessor: (r) => r.available, align: "end", hideable: false, cell: available },
    { id: "committed", header: "Committed", accessor: (r) => r.committed, align: "end", hideBelow: "sm", cell: committed },
    { id: "incoming", header: "Incoming", accessor: (r) => r.incomingUnits, align: "end", hideBelow: "md", cell: incoming },
    { id: "alert", header: "Low at", accessor: (r) => r.alertAt, align: "end", hideBelow: "lg", cell: alert },
  ])

  function setShow(next: Show) {
    router.setQuery({ show: next === "all" ? null : next, page: null }, { replace: true })
  }
</script>

{#snippet print(r: Row)}
  <span class="flex min-w-0 items-center gap-3">
    <PrintPhoto src={r.product.photo} class="size-[calc(var(--br-row-tall,3.5rem)-1rem)]" />
    <span class="flex min-w-0 flex-col gap-0.5">
      <InlineLink to={`/products/${r.product.id}`} class="max-w-full self-start truncate">{r.product.name}</InlineLink>
      <!-- On a narrow table, the size and frame sit under the product name. -->
      <span class="truncate text-[12px] text-muted-foreground @min-[52rem]/data-table:hidden">{r.title}</span>
    </span>
  </span>
{/snippet}
{#snippet size(r: Row)}<span class="text-muted-foreground">{r.variant.size} cm</span>{/snippet}
{#snippet finish(r: Row)}<span class="text-muted-foreground">{r.variant.finish}</span>{/snippet}
{#snippet sku(r: Row)}<span class="font-mono text-[12px] text-muted-foreground">{r.variant.sku}</span>{/snippet}
{#snippet available(r: Row)}
  <AdjustStock row={r} open={adjusting === r.id} onOpenChange={(open) => { adjusting = open ? r.id : null }} />
{/snippet}
{#snippet committed(r: Row)}
  <span class={cn("tabular-nums", !r.committed && "text-muted-foreground")}>{count(r.committed)}</span>
{/snippet}
{#snippet incoming(r: Row)}
  {#if r.incomingUnits}
    <span class="flex flex-col items-end gap-0.5">
      <span class="tabular-nums">{count(r.incomingUnits)}</span>
      <span class="text-[12px] text-muted-foreground tabular-nums">{day(r.incoming[0].expected)}</span>
    </span>
  {:else}
    <span class="text-muted-foreground tabular-nums">0</span>
  {/if}
{/snippet}
{#snippet alert(r: Row)}
  <span class={cn("tabular-nums", !r.ownAlert && "text-muted-foreground")} title={r.ownAlert ? "Its own level" : "The store's setting"}>
    {count(r.alertAt)}<span class="sr-only">{r.ownAlert ? ", its own level" : ", the store's setting"}</span>
  </span>
{/snippet}

<div class={pageStack}>
  <PageHeader title="Inventory">
    {#snippet description()}
      {plural(all.length, "variant")} across {plural(shop.products.length, "print")} · <span class="tabular-nums">{counts.low}</span> running low, <span class="tabular-nums">{counts.out}</span> out of stock
    {/snippet}
  </PageHeader>
  <DataTable
    label="Inventory"
    class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
    data={rows}
    {columns}
    getRowId={(r) => r.id}
    selectable={false}
    searchPlaceholder="Search prints or SKUs"
    search={q.get("q") ?? ""}
    onSearchChange={(next) => router.setQuery({ q: next || null, page: null }, { replace: true })}
    {filters}
    onFiltersChange={(next) =>
      router.setQuery(
        {
          product: next.product?.length ? shop.products.filter((p) => next.product.includes(p.name)).map((p) => p.id).join(",") : null,
          size: next.size?.length ? next.size.join(",") : null,
          finish: next.finish?.length ? next.finish.join(",") : null,
          page: null,
        },
        { replace: true },
      )}
    defaultSort={{ id: "product", direction: "ascending" }}
    {page}
    onPageChange={(next) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })}
    defaultPageSize={20}
    pageSizes={[20, 50, 100]}
    emptyTitle={show === "out" ? "Nothing is out of stock" : show === "low" ? "Nothing is running low" : "No variants match"}
    emptyDescription={show === "all" ? "Try another search, or clear the filters." : "Every variant here has more than its low-stock level."}
  >
    {#snippet toolbar()}
      <SegmentedControl aria-label="Show" value={show} onValueChange={(v) => { if (v) setShow(v) }} class="[--segmented-control-height:1.5rem]">
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="low">Low <span class="text-muted-foreground tabular-nums">{counts.low}</span></SegmentedControlItem>
        <SegmentedControlItem value="out">Out of stock <span class="text-muted-foreground tabular-nums">{counts.out}</span></SegmentedControlItem>
      </SegmentedControl>
    {/snippet}
    {#snippet rowActions(r)}
      <MenuItem value="adjust" onSelect={() => { adjusting = r.id }}>Adjust stock</MenuItem>
      {#each r.incoming as i (i.id)}
        <MenuItem value={`receive-${i.id}`} onSelect={() => actions.receiveIncoming(i.id)}>Receive {i.quantity} due {day(i.expected)}</MenuItem>
      {/each}
      <MenuItem value="alert" onSelect={() => { alerting = r }}>Set low-stock level</MenuItem>
      <MenuSeparator />
      <MenuItem value="product" onSelect={() => router.navigate(`/products/${r.product.id}`)}>View product</MenuItem>
    {/snippet}
  </DataTable>
  <LowStockDialog row={alerting} onClose={() => { alerting = null }} />
</div>
