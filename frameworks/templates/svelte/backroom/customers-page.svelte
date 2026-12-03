<script lang="ts">
  import { Download, UserPlus } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem } from "$lib/components/keyframery/menu"

  import CustomerDialog from "./customer-dialog.svelte"
  import { historyOf } from "./customers"
  import type { Customer } from "./data"
  import { ago, count, moneyWhole, plural } from "./format"
  import { csvCell, downloadText, icon, InlineLink, pageStack, PageHeader, PersonAvatar } from "./kit"
  import { useRouter } from "./router.svelte"
  import { toaster, useStore } from "./store.svelte"

  type Row = Customer & { orderCount: number; spent: number; last?: string; kind: "Retail" | "Wholesale" }

  const store = useStore()
  const router = useRouter()
  const shop = $derived(store.state)
  let selected = $state.raw<string[]>([])
  let adding = $state(false)

  const rows = $derived<Row[]>(shop.customers.map((c) => {
    const h = historyOf(shop.orders, c.id)
    return { ...c, orderCount: h.count, spent: h.spent, last: h.last, kind: c.company ? "Wholesale" : "Retail" }
  }))
  const tags = $derived([...new Set(shop.customers.flatMap((c) => c.tags))].sort())

  const columns = $derived<DataTableColumnDef<Row>[]>([
    { id: "name", header: "Customer", accessor: (c) => `${c.name} ${c.email} ${c.company ?? ""}`, sortValue: (c) => c.name, searchable: true, hideable: false, sticky: true, cell: name },
    { id: "kind", header: "Type", hideBelow: "lg", filter: { options: [{ value: "Retail" }, { value: "Wholesale" }] }, cell: kind },
    { id: "location", header: "Location", accessor: (c) => `${c.address.city}, ${c.address.country}`, hideBelow: "md", cell: location },
    { id: "tags", header: "Tags", accessor: (c) => c.tags, hideBelow: "lg", filter: { options: tags.map((value) => ({ value })) }, cell: tagsCell },
    {
      id: "marketing", header: "Email", accessor: (c) => (c.marketing ? "Subscribed" : "Not subscribed"), hideBelow: "lg",
      filter: { title: "Email consent", options: [{ value: "Subscribed" }, { value: "Not subscribed" }] }, cell: marketing,
    },
    { id: "orders", header: "Orders", accessor: (c) => c.orderCount, align: "end", cell: orders },
    { id: "spent", header: "Spent", accessor: (c) => c.spent, align: "end", cell: spent },
    { id: "last", header: "Last order", accessor: (c) => c.last ?? "", hideBelow: "sm", cell: last },
  ])

  function exportCustomers(list: Row[]) {
    const header = ["Name", "Email", "Phone", "Company", "City", "Country", "Tags", "Email consent", "Orders", "Spent (EUR)", "Customer since"]
    const lines = list.map((c) => [c.name, c.email, c.phone ?? "", c.company ?? "", c.address.city, c.address.country, c.tags.join("; "), c.marketing ? "Yes" : "No", c.orderCount, (c.spent / 100).toFixed(2), c.createdAt.slice(0, 10)])
    const name = `customers-${list.length}.csv`
    downloadText(name, [header, ...lines].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
    toaster.success(`Exported ${plural(list.length, "customer")}`, { description: name })
  }

  const wholesale = $derived(shop.customers.filter((c) => c.company).length)
</script>

{#snippet name(c: Row)}
  <span class="flex min-w-0 items-center gap-2.5">
    <PersonAvatar person={c} size="md" />
    <span class="flex min-w-0 flex-col gap-0.5">
      <InlineLink to={`/customers/${c.id}`} class="h-6 self-start">{c.name}</InlineLink>
      <span class="truncate text-[12px] text-muted-foreground">{c.company ?? c.email}</span>
    </span>
  </span>
{/snippet}
{#snippet kind(c: Row)}<span class="text-muted-foreground">{c.kind}</span>{/snippet}
{#snippet location(c: Row)}<span class="text-muted-foreground">{c.address.city}, {c.address.country}</span>{/snippet}
{#snippet tagsCell(c: Row)}
  <span class="flex flex-wrap gap-1">
    {#each c.tags as tag (tag)}<Badge variant="outline">{tag}</Badge>{/each}
  </span>
{/snippet}
{#snippet marketing(c: Row)}
  <span class={c.marketing ? "" : "text-muted-foreground"}>{c.marketing ? "Subscribed" : "No"}</span>
{/snippet}
{#snippet orders(c: Row)}<span class="tabular-nums">{count(c.orderCount)}</span>{/snippet}
{#snippet spent(c: Row)}<span class="font-medium tabular-nums">{moneyWhole(c.spent)}</span>{/snippet}
{#snippet last(c: Row)}<span class="text-muted-foreground tabular-nums">{c.last ? ago(c.last) : "None yet"}</span>{/snippet}

<div class={pageStack}>
  <PageHeader title="Customers" description={`${plural(shop.customers.length, "customer")} · ${count(wholesale)} shops and galleries buy wholesale`}>
    {#snippet actions()}
      <Button onclick={() => exportCustomers(rows)}><Download {...icon} /> Export</Button>
      <Button variant="primary" onclick={() => { adding = true }}><UserPlus {...icon} /> Add customer</Button>
    {/snippet}
  </PageHeader>

  <DataTable
    label="Customers"
    class="[--data-table-row-height:var(--br-row-tall,3.5rem)]"
    data={rows}
    {columns}
    getRowId={(c) => c.id}
    selectable
    bind:selected
    defaultSort={{ id: "spent", direction: "descending" }}
    defaultPageSize={20}
    pageSizes={[10, 20, 50, 100]}
    searchPlaceholder="Search by name, email or shop"
    emptyTitle="No customers match"
    emptyDescription="Try another name, or clear the filters."
  >
    {#snippet rowActions(c)}
      <MenuItem value="view" onSelect={() => router.navigate(`/customers/${c.id}`)}>View customer</MenuItem>
      {#if router.exists("/orders/new")}
        <MenuItem value="order" onSelect={() => router.navigate(`/orders/new?customer=${c.id}`)}>Create order</MenuItem>
      {/if}
      <MenuItem value="copy" onSelect={() => {
        void navigator.clipboard?.writeText(c.email)
        toaster.success("Email copied", { description: c.email })
      }}>
        Copy email
      </MenuItem>
    {/snippet}
    {#snippet bulkActions(ids)}
      <DataTableBulkAction label="Export" onclick={() => exportCustomers(rows.filter((r) => ids.includes(r.id)))}>
        {#snippet icon()}<Download size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
      </DataTableBulkAction>
    {/snippet}
  </DataTable>
  <CustomerDialog open={adding} onClose={() => { adding = false }} />
</div>
