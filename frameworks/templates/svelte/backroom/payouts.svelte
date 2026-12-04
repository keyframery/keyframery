<script lang="ts">
  import { Download } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { DataTable, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem } from "$lib/components/keyframery/menu"
  import { NOW, type Payout } from "./data"
  import { day, money, plural } from "./format"
  import { icon, InlineLink, pageStack, PageHeader } from "./kit"
  import { useRouter } from "./router.svelte"
  import { payoutsOf, useStore } from "./store.svelte"
  import PayoutBadge from "./payout-badge.svelte"
  import BalanceCell from "./payout-balance-cell.svelte"
  import { exportPayouts, longDay, payments, PAYOUT_STATUS } from "./payout-format"

  type Row = Payout & { payments: number }

  const store = useStore()
  const router = useRouter()
  let state = $derived(store.state)
  let q = $derived(router.query)
  let list = $derived(payoutsOf(state))
  let rows: Row[] = $derived(list.map((p) => ({ ...p, payments: payments(p) })))
  let next = $derived(list.find((p) => p.status === "scheduled"))
  let moving = $derived(list.find((p) => p.status === "in_transit"))
  const month = new Date(NOW).toISOString().slice(0, 7)
  let thisMonth = $derived(list.filter((p) => p.status === "paid" && p.arrivesAt.startsWith(month)))

  const columns: DataTableColumnDef<Row>[] = [
    {
      id: "date",
      header: "Date",
      accessor: (p) => p.initiatedAt,
      hideable: false,
      sticky: true,
      cell: dateCell,
    },
    {
      id: "status",
      header: "Status",
      accessor: (p) => PAYOUT_STATUS[p.status].label,
      filter: { options: Object.values(PAYOUT_STATUS).map(({ label }) => ({ value: label })) },
      cell: statusCell,
    },
    { id: "arrives", header: "Arrives", accessor: (p) => p.arrivesAt, hideBelow: "md", cell: arrivesCell },
    { id: "bank", header: "Bank", accessor: (p) => p.bank, sortable: false, hideBelow: "lg", cell: bankCell },
    { id: "payments", header: "Payments", accessor: (p) => p.payments, align: "end", hideBelow: "lg", cell: paymentsCell },
    { id: "fees", header: "Fees", accessor: (p) => p.fees, align: "end", hideBelow: "md", cell: feesCell },
    { id: "amount", header: "Amount", accessor: (p) => p.amount, align: "end", cell: amountCell },
  ]

  let sortParam = $derived(q.get("sort"))
  let sort = $derived(sortParam
    ? { id: sortParam.replace(/^-/, ""), direction: sortParam.startsWith("-") ? "descending" as const : "ascending" as const }
    : { id: "date", direction: "descending" as const })
  let filters = $derived({ status: q.get("status")?.split(",").filter(Boolean) ?? [] })
</script>

{#snippet dateCell(p: Row)}
  <InlineLink to={`/payouts/${p.id}`} label={`Payout of ${day(p.initiatedAt)}`} class="tabular-nums">{longDay(p.initiatedAt)}</InlineLink>
{/snippet}

{#snippet statusCell(p: Row)}
  <PayoutBadge status={p.status} />
{/snippet}

{#snippet arrivesCell(p: Row)}
  <span class="text-muted-foreground tabular-nums">{longDay(p.arrivesAt)}</span>
{/snippet}

{#snippet bankCell(p: Row)}
  <span class="text-muted-foreground">{p.bank}</span>
{/snippet}

{#snippet paymentsCell(p: Row)}
  <span class="tabular-nums">{p.payments}</span>
{/snippet}

{#snippet feesCell(p: Row)}
  <span class="text-muted-foreground tabular-nums">−{money(p.fees)}</span>
{/snippet}

{#snippet amountCell(p: Row)}
  <span class="font-medium tabular-nums">{money(p.amount)}</span>
{/snippet}

<div class={pageStack}>
  <PageHeader
    title="Payouts"
    description={`Card payments from the online store, paid out every Wednesday and Saturday to ${list[0]?.bank ?? "your bank"}`}
  >
    {#snippet actions()}
      <Button onclick={() => exportPayouts(state, list, "all")}>
        <Download {...icon} />
        Export
      </Button>
    {/snippet}
  </PageHeader>
  <Card class="py-0">
    <CardContent class="grid px-0 sm:grid-cols-3">
      {#if next}
        <BalanceCell label="Next payout" to={`/payouts/${next.id}`} linkLabel={`Next payout, ${money(next.amount)}`} amount={next.amount} big>
          {longDay(next.initiatedAt)}, in the bank {longDay(next.arrivesAt)} · {plural(payments(next), "payment")} so far
        </BalanceCell>
      {/if}
      {#if moving}
        <BalanceCell label="On its way" to={`/payouts/${moving.id}`} linkLabel={`Payout on its way, ${money(moving.amount)}`} amount={moving.amount}>
          Sent {longDay(moving.initiatedAt)}, arriving {longDay(moving.arrivesAt)}
        </BalanceCell>
      {/if}
      <BalanceCell
        label={`Paid out in ${new Date(NOW).toLocaleString("en-IE", { month: "long", timeZone: "UTC" })}`}
        amount={thisMonth.reduce((s, p) => s + p.amount, 0)}
      >
        {plural(thisMonth.length, "payout")} to {list[0]?.bank}
      </BalanceCell>
    </CardContent>
  </Card>
  <DataTable
    label="Payouts"
    data={rows}
    columns={columns}
    getRowId={(p) => p.id}
    selectable={false}
    searchPlaceholder="Search payouts"
    {filters}
    onFiltersChange={(f) => router.setQuery({ status: f.status?.length ? f.status.join(",") : null, page: null }, { replace: true })}
    sort={sort}
    onSortChange={(s) => router.setQuery({ sort: s && !(s.id === "date" && s.direction === "descending") ? `${s.direction === "descending" ? "-" : ""}${s.id}` : null, page: null }, { replace: true })}
    page={Math.max(1, Number(q.get("page") ?? 1) || 1)}
    onPageChange={(p) => router.setQuery({ page: p > 1 ? String(p) : null }, { replace: true })}
    defaultPageSize={20}
    pageSizes={[10, 20, 50]}
    emptyTitle="No payouts match"
    emptyDescription="Clear the filter to see every payout."
  >
    {#snippet rowActions(p)}
      <MenuItem value="view" onSelect={() => router.navigate(`/payouts/${p.id}`)}>View payout</MenuItem>
      <MenuItem value="export" onSelect={() => exportPayouts(state, [p], p.id.replace("po-", ""))}>Export as CSV</MenuItem>
    {/snippet}
  </DataTable>
</div>
