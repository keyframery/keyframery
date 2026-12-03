<script lang="ts">
  import { Archive, CircleDot, Plus } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem, MenuSeparator } from "$lib/components/keyframery/menu"

  import type { Collection, Product, ProductStatus } from "./data"
  import { count, moneyWhole, plural } from "./format"
  import { icon, InlineLink, pageStack, PageHeader, PRODUCT_STATUS, PrintPhoto, stockOf } from "./kit"
  import { unitsSold } from "./products"
  import { linkProps, useRouter } from "./router.svelte"
  import { stockLevel, useStore } from "./store.svelte"

  const COLLECTIONS: Collection[] = ["Coast", "Walks", "Places", "Kitchen"]
  type Row = Product & { stock: number; low: number; sold: number; from: number; to: number }

  const store = useStore()
  const { actions } = store
  const router = useRouter()
  const shop = $derived(store.state)
  const sold = $derived(unitsSold(shop.orders))
  let selected = $state.raw<string[]>([])

  const rows = $derived<Row[]>(shop.products.map((p) => {
    const prices = p.variants.map((v) => v.price)
    return { ...p, stock: stockOf(p), low: p.variants.filter((v) => stockLevel(shop, v) !== "ok").length, sold: sold.get(p.id) ?? 0, from: Math.min(...prices), to: Math.max(...prices) }
  }))

  const columns: DataTableColumnDef<Row>[] = [
    { id: "name", header: "Print", searchable: true, hideable: false, sticky: true, accessor: (p) => `${p.name} ${p.handle}`, sortValue: (p) => p.name, cell: print },
    { id: "status", header: "Status", accessor: (p) => PRODUCT_STATUS[p.status].label, filter: { options: Object.values(PRODUCT_STATUS).map(({ label }) => ({ value: label })) }, cell: status },
    { id: "collection", header: "Collection", hideBelow: "md", filter: { options: COLLECTIONS.map((value) => ({ value })) }, cell: collection },
    { id: "stock", header: "Inventory", accessor: (p) => p.stock, hideBelow: "sm", cell: inventory },
    { id: "sold", header: "Sold, 30 days", accessor: (p) => p.sold, align: "end", hideBelow: "lg", cell: soldCell },
    { id: "price", header: "Price", accessor: (p) => p.from, align: "end", cell: price },
  ]
  const active = $derived(shop.products.filter((p) => p.status === "active").length)

  function setStatus(ids: string[], status: ProductStatus) {
    for (const p of shop.products) {
      if (ids.includes(p.id) && p.status !== status) {
        actions.updateProduct(p.id, { status }, status === "archived" ? "Product archived" : status === "active" ? "Product published" : "Moved to drafts")
      }
    }
    selected = []
  }
</script>

{#snippet print(p: Row)}
  <span class="flex min-w-0 items-center gap-3">
    <PrintPhoto src={p.photo} class="size-[calc(var(--br-row-tall,3.5rem)-1rem)]" />
    <span class="flex min-w-0 flex-col gap-0.5">
      <InlineLink to={`/products/${p.id}`} class="self-start">{p.name}</InlineLink>
      <span class="text-[12px] text-muted-foreground">{plural(p.variants.length, "variant")}</span>
    </span>
  </span>
{/snippet}
{#snippet status(p: Row)}
  <Badge variant={PRODUCT_STATUS[p.status].variant}>{PRODUCT_STATUS[p.status].label}</Badge>
{/snippet}
{#snippet collection(p: Row)}
  <span class="text-muted-foreground">{p.collection}</span>
{/snippet}
{#snippet inventory(p: Row)}
  <!-- Open the stock figure in Inventory, filtered to this print. -->
  <span class="flex flex-col items-start gap-0.5">
    <InlineLink to={`/inventory?product=${p.id}`} label={`${p.name} inventory, ${count(p.stock)} in stock`} class="font-normal tabular-nums">
      {count(p.stock)} in stock
    </InlineLink>
    {#if p.low > 0}<span class="text-[12px] text-[color:var(--chart-4)]">{plural(p.low, "variant")} running low</span>{/if}
  </span>
{/snippet}
{#snippet soldCell(p: Row)}<span class="tabular-nums">{count(p.sold)}</span>{/snippet}
{#snippet price(p: Row)}<span class="tabular-nums">{moneyWhole(p.from)} to {moneyWhole(p.to)}</span>{/snippet}

<div class={pageStack}>
  <PageHeader title="Products" description={`${plural(active, "print")} on sale · ${plural(shop.products.length - active, "other")} in drafts or archived`}>
    {#snippet actions()}
      {#if router.exists("/products/new")}
        {@const link = linkProps(router, "/products/new")}
        <Button variant="primary" onclick={link.onclick}>
          {#snippet render({ props, state, children })}
            <a {...props} href={link.href}>{@render children?.(state)}</a>
          {/snippet}
          <Plus {...icon} />
          Add product
        </Button>
      {/if}
    {/snippet}
  </PageHeader>
  <DataTable
    label="Products"
    class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
    data={rows}
    {columns}
    getRowId={(p) => p.id}
    selectable
    bind:selected
    defaultSort={{ id: "sold", direction: "descending" }}
    defaultPageSize={20}
    pageSizes={[10, 20, 50]}
    searchPlaceholder="Search prints"
    emptyTitle="No prints match"
    emptyDescription="Try another name, or clear the filters."
  >
    {#snippet rowActions(p)}
      <MenuItem value="edit" onSelect={() => router.navigate(`/products/${p.id}`)}>Edit</MenuItem>
      {#if p.status !== "active"}
        <MenuItem value="publish" onSelect={() => setStatus([p.id], "active")}>Publish</MenuItem>
      {/if}
      <MenuSeparator />
      {#if p.status === "archived"}
        <MenuItem value="restore" onSelect={() => setStatus([p.id], "draft")}>Restore to drafts</MenuItem>
      {:else}
        <MenuItem value="archive" destructive onSelect={() => setStatus([p.id], "archived")}>Archive</MenuItem>
      {/if}
    {/snippet}
    {#snippet bulkActions(ids)}
      <DataTableBulkAction label="Publish" onclick={() => setStatus(ids, "active")}>
        {#snippet icon()}<CircleDot size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
      </DataTableBulkAction>
      <DataTableBulkAction tone="destructive" label="Archive" onclick={() => setStatus(ids, "archived")}>
        {#snippet icon()}<Archive size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
      </DataTableBulkAction>
    {/snippet}
  </DataTable>
</div>
