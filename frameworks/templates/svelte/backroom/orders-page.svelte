<script lang="ts">
  import { Ban, CircleCheck, CircleDashed, Download, Plus, Printer, setLucideProps, Truck } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { DataTable, DataTableBulkAction, type DataTableColumnDef, type DataTableSort } from "$lib/components/keyframery/data-table"
  import { MenuItem, MenuSeparator } from "$lib/components/keyframery/menu"

  import type { Order } from "./data"
  import { ordersToCsv, storeSlug } from "./export"
  import { money, plural, when } from "./format"
  import { downloadText, FulfilmentBadge, icon, InlineLink, itemsIn, pageStack, PageHeader, PAYMENT, PaymentBadge, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { CHANNEL_LABEL, customerOf, toaster, unfulfilledCount, useStore } from "./store.svelte"
  import CancelDialog from "./cancel-dialog.svelte"
  import FulfilDialog from "./fulfil-dialog.svelte"

  type Row = Order & { customerName: string; customerEmail: string; avatar?: string }

  // Filter options accept icon components and render them without props.
  setLucideProps({ size: icon.size, strokeWidth: icon.strokeWidth })

  const FILTER_KEYS = ["payment", "fulfilment", "channel"] as const
  const fulfilmentLabel = (o: Order) => (o.status === "cancelled" ? "Cancelled" : o.fulfilment === "unfulfilled" ? "Unfulfilled" : "Fulfilled")

  const store = useStore()
  const { actions } = store
  const snapshot = $derived(store.state)
  const router = useRouter()
  const q = $derived(router.query)
  let selected = $state.raw<string[]>([])
  let fulfilling = $state.raw<Order | null>(null)
  let cancelling = $state.raw<Order | null>(null)

  const rows = $derived<Row[]>(
    [...snapshot.orders]
      .sort((a, b) => b.number - a.number)
      .map((order) => {
        const customer = customerOf(snapshot, order.customerId)
        return { ...order, customerName: customer?.name ?? "Guest", customerEmail: customer?.email ?? "", avatar: customer?.avatar }
      }),
  )

  /* The table's state lives in the address, so a filtered list can be shared, reloaded and gone back to. */
  const filters = $derived(Object.fromEntries(FILTER_KEYS.map((key) => [key, q.get(key)?.split(",").filter(Boolean) ?? []])))
  const sortParam = $derived(q.get("sort"))
  const sort = $derived<DataTableSort>(sortParam
    ? { id: sortParam.replace(/^-/, ""), direction: sortParam.startsWith("-") ? "descending" : "ascending" }
    : { id: "number", direction: "descending" })
  const page = $derived(Math.max(1, Number(q.get("page") ?? 1) || 1))

  const columns = $derived<DataTableColumnDef<Row>[]>([
    {
      id: "number",
      header: "Order",
      accessor: (o) => `#${o.number}`,
      sortValue: (o) => o.number,
      searchable: true,
      hideable: false,
      sticky: true,
      cell: orderNumber,
    },
    { id: "date", header: "Date", accessor: (o) => o.createdAt, hideBelow: "md", cell: orderDate },
    {
      id: "customer",
      header: "Customer",
      accessor: (o) => `${o.customerName} ${o.customerEmail}`,
      sortValue: (o) => o.customerName,
      searchable: true,
      cell: orderCustomer,
    },
    {
      id: "channel",
      header: "Channel",
      accessor: (o) => CHANNEL_LABEL[o.channel],
      hideBelow: "lg",
      filter: { options: Object.values(CHANNEL_LABEL).map((value) => ({ value })) },
      cell: orderChannel,
    },
    {
      id: "payment",
      header: "Payment",
      accessor: (o) => PAYMENT[o.payment].label,
      filter: { options: Object.values(PAYMENT).map(({ label }) => ({ value: label })) },
      cell: orderPayment,
    },
    {
      id: "fulfilment",
      header: "Fulfilment",
      accessor: fulfilmentLabel,
      hideBelow: "sm",
      filter: {
        options: [
          { value: "Unfulfilled", icon: CircleDashed },
          { value: "Fulfilled", icon: CircleCheck },
          { value: "Cancelled", icon: Ban },
        ],
      },
      cell: orderFulfilment,
    },
    { id: "items", header: "Items", accessor: itemsIn, align: "end", hideBelow: "lg" },
    { id: "total", header: "Total", accessor: (o) => o.total, align: "end", cell: orderTotal },
  ])

  function exportOrders(orders: Order[], what: string) {
    const { text, rows: n } = ordersToCsv(snapshot, orders)
    const name = `${storeSlug(snapshot)}-orders-${what}.csv`
    downloadText(name, text)
    toaster.success(`Exported ${plural(n, "order")}`, { description: name })
  }

  const pick = (ids: string[]) => snapshot.orders.filter((o) => ids.includes(String(o.number)))
  const open = $derived(unfulfilledCount(snapshot))

  /** A believable tracking number for a bulk fulfilment: An Post's "CE…IE", DHL's ten digits. */
  function trackingFor(o: Order) {
    const n = String(o.number * 7919).padStart(9, "0").slice(-9)
    return o.address.country === "Ireland" ? `CE${n}IE` : `${n}${o.number % 10}`
  }

  function fulfilBulk(orders: Order[]) {
    for (const order of orders) {
      actions.fulfilOrder(order.number, {
        carrier: order.address.country === "Ireland" ? "An Post" : "DHL",
        tracking: trackingFor(order),
        notify: true,
      })
    }
    selected = []
  }
</script>

{#snippet orderNumber(order: Row)}
  <InlineLink to={`/orders/${order.number}`} label={`Order ${order.number}`}>#{order.number}</InlineLink>
{/snippet}
{#snippet orderDate(order: Row)}
  <span class="text-muted-foreground tabular-nums">{when(order.createdAt)}</span>
{/snippet}
{#snippet orderCustomer(order: Row)}
  <span class="flex min-w-0 items-center gap-2">
    <PersonAvatar person={{ name: order.customerName, avatar: order.avatar }} />
    <span class="truncate font-medium">{order.customerName}</span>
  </span>
{/snippet}
{#snippet orderChannel(order: Row)}
  <span class="text-muted-foreground">{CHANNEL_LABEL[order.channel]}</span>
{/snippet}
{#snippet orderPayment(order: Row)}
  <PaymentBadge {order} />
{/snippet}
{#snippet orderFulfilment(order: Row)}
  <FulfilmentBadge {order} />
{/snippet}
{#snippet orderTotal(order: Row)}
  <span class="font-medium tabular-nums">{money(order.total)}</span>
{/snippet}

<div class={pageStack}>
  <PageHeader title="Orders">
    {#snippet description()}
      {plural(snapshot.orders.length, "order")} in the last six months · <span class="tabular-nums">{open}</span> waiting to be sent
    {/snippet}
    {#snippet actions()}
      <Button onclick={() => exportOrders(snapshot.orders, "all")}>
        <Download {...icon} />
        Export
      </Button>
      {#if router.exists("/orders/new")}
        {@const link = linkProps(router, "/orders/new")}
        <Button variant="primary" onclick={link.onclick}>
          {#snippet render({ props, state, children })}
            <a {...props} href={link.href}>{@render children?.(state)}</a>
          {/snippet}
          <Plus {...icon} />
          Create order
        </Button>
      {/if}
    {/snippet}
  </PageHeader>
  <DataTable
    label="Orders"
    data={rows}
    {columns}
    getRowId={(order) => String(order.number)}
    selectable
    searchPlaceholder="Search by order, name or email"
    search={q.get("q") ?? ""}
    onSearchChange={(next) => router.setQuery({ q: next || null, page: null }, { replace: true })}
    {filters}
    onFiltersChange={(next) => router.setQuery({ ...Object.fromEntries(FILTER_KEYS.map((key) => [key, next[key]?.length ? next[key].join(",") : null])), page: null }, { replace: true })}
    {sort}
    onSortChange={(next) => router.setQuery({ sort: next && !(next.id === "number" && next.direction === "descending") ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null }, { replace: true })}
    {page}
    onPageChange={(next) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })}
    defaultPageSize={20}
    pageSizes={[10, 20, 50, 100]}
    {selected}
    onSelectedChange={(next) => { selected = next }}
    emptyTitle="No orders match"
    emptyDescription="Try another search, or clear the filters."
  >
    {#snippet rowActions(order)}
      <MenuItem value="view" onSelect={() => router.navigate(`/orders/${order.number}`)}>View order</MenuItem>
      <MenuItem value="fulfil" disabled={order.status === "cancelled" || order.fulfilment === "fulfilled"} onSelect={() => { fulfilling = order }}>
        Fulfil order
      </MenuItem>
      <MenuItem
        value="copy"
        onSelect={() => {
          void navigator.clipboard?.writeText(`#${order.number}`)
          toaster.success(`Copied #${order.number}`)
        }}
      >
        Copy order number
      </MenuItem>
      <MenuSeparator />
      <MenuItem value="cancel" destructive disabled={order.status === "cancelled"} onSelect={() => { cancelling = order }}>
        Cancel order
      </MenuItem>
    {/snippet}
    {#snippet bulkActions(ids)}
      {@const chosen = pick(ids)}
      {@const sendable = chosen.filter((order) => order.status === "open" && order.fulfilment === "unfulfilled")}
      <DataTableBulkAction
        label={sendable.length ? `Fulfil ${sendable.length}` : "Fulfil"}
        disabled={!sendable.length}
        onclick={() => fulfilBulk(sendable)}
      >
        {#snippet icon()}<Truck size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
      </DataTableBulkAction>
      {#if router.exists("/orders/packing-slips")}
        <DataTableBulkAction
          label="Packing slips"
          onclick={() => router.navigate(`/orders/packing-slips?orders=${chosen.map((order) => order.number).sort((a, b) => a - b).join(",")}`)}
        >
          {#snippet icon()}<Printer size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
        </DataTableBulkAction>
      {/if}
      <DataTableBulkAction label="Export" onclick={() => exportOrders(chosen, `${chosen.length}-selected`)}>
        {#snippet icon()}<Download size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
      </DataTableBulkAction>
    {/snippet}
  </DataTable>
  <FulfilDialog order={fulfilling} onClose={() => { fulfilling = null }} />
  <CancelDialog order={cancelling} onClose={() => { cancelling = null }} />
</div>
