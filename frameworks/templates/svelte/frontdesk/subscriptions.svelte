<script lang="ts">
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import type { DataTableColumnDef } from "$lib/components/keyframery/data-table"

  import { subscriptionMrr, type Subscription } from "./data"
  import { count, date, money } from "./format"
  import { useLanguage } from "./i18n"
  import { InlineLink, PageHeader, pageStack } from "./kit"
  import { countKey, usePeopleT } from "./people-strings"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import SubscriptionStatus from "./subscription-status.svelte"
  import { portfolioMrr, subscriptionIntervals, subscriptionOptions, subscriptionPath, subscriptionStatuses } from "./subscription-values"
  import TableContent from "./table-content.svelte"
  import TableFooter from "./table-footer.svelte"
  import TableToolbar from "./table-toolbar.svelte"
  import DataTable from "./table.svelte"

  type Row = Subscription & { customer: string; domain: string; plan: string }

  const store = useStore()
  const router = useRouter()
  const language = useLanguage()
  const t = usePeopleT()
  const filterKeys = ["status", "plan", "interval"] as const
  const pageSizes = [10, 20, 50]

  let query = $derived(router.query)
  let rows: Row[] = $derived(store.state.subscriptions.map((subscription) => {
    const company = store.state.companies.find((row) => row.id === subscription.companyId)
    return {
      ...subscription,
      customer: company?.name ?? t("Unknown customer"),
      domain: company?.domain ?? "",
      plan: store.state.plans.find((row) => row.id === subscription.planId)?.name ?? subscription.planId,
    }
  }))
  let columns: DataTableColumnDef<Row>[] = $derived([
    {
      id: "customer", header: t("Customer"), accessor: (row) => `${row.customer} ${row.domain}`,
      sortValue: (row) => row.customer, searchable: true, hideable: false, cell: customerCell,
    },
    {
      id: "plan", header: t("Plan"), accessor: (row) => row.planId, sortValue: (row) => row.plan, hideBelow: "sm",
      filter: { title: t("Plan"), options: store.state.plans.map(({ id, name }) => ({ value: id, label: name })) },
      cell: planCell,
    },
    {
      id: "status", header: t("Status"), accessor: (row) => row.status,
      filter: { title: t("Status"), options: subscriptionOptions(subscriptionStatuses, t) }, cell: statusCell,
    },
    {
      id: "interval", header: t("Cycle"), accessor: (row) => row.interval, hideBelow: "lg",
      filter: { title: t("Cycle"), options: subscriptionOptions(subscriptionIntervals, t) }, cell: intervalCell,
    },
    { id: "seats", header: t("Seats"), accessor: (row) => row.seats, align: "end", hideBelow: "lg", cell: seatsCell },
    {
      id: "renewal", header: t("Renews"), accessor: (row) => row.status === "active" ? row.renewsAt : "",
      hideBelow: "md", cell: renewalCell,
    },
    { id: "mrr", header: t("MRR"), accessor: subscriptionMrr, align: "end", cell: mrrCell },
  ])
  let active = $derived(rows.filter((row) => row.status === "active"))
  let trialing = $derived(rows.filter((row) => row.status === "trialing").length)
  let customers = $derived(new Set(active.map((row) => row.companyId)).size)
  let requestedSort = $derived(query.get("sort"))
  let sortId = $derived(requestedSort?.replace(/^-/, ""))
  let sort = $derived(sortId && columns.some((column) => column.id === sortId)
    ? { id: sortId, direction: requestedSort?.startsWith("-") ? "descending" as const : "ascending" as const } : null)
  let requestedSize = $derived(Number(query.get("size")))
  let filters = $derived(Object.fromEntries(filterKeys.map((key) => [key, query.get(key)?.split(",").filter(Boolean) ?? []])))
  let hiddenColumns = $derived(query.get("hide")?.split(",").filter(Boolean) ?? [])
  let metrics = $derived([
    [t("Monthly recurring revenue"), money(portfolioMrr(rows), language()), t("From active subscriptions")],
    [t("Active subscriptions"), count(active.length, language()), t(countKey(customers, "Across 1 customer", "Across {count} customers"), { count: count(customers, language()) })],
    [t("Trials"), count(trialing, language()), t("Currently evaluating Larkspur")],
  ])
  const getRowId = (row: Row) => row.id
</script>

{#snippet customerCell(row: Row)}
  <span class="flex min-w-0 flex-col items-start">
    <InlineLink to={subscriptionPath(row.id)} class="whitespace-normal text-start">{row.customer}</InlineLink>
    <span class="text-xs text-muted-foreground @max-[30rem]/data-table:hidden"><bdi>{row.domain}</bdi></span>
    <span class="text-xs text-muted-foreground @min-[30rem]/data-table:hidden">{row.plan} · {t(subscriptionIntervals[row.interval])}</span>
  </span>
{/snippet}
{#snippet planCell(row: Row)}{row.plan}{/snippet}
{#snippet statusCell(row: Row)}<SubscriptionStatus status={row.status} />{/snippet}
{#snippet intervalCell(row: Row)}{t(subscriptionIntervals[row.interval])}{/snippet}
{#snippet seatsCell(row: Row)}<bdi>{count(row.seats, language())}</bdi>{/snippet}
{#snippet renewalCell(row: Row)}<bdi class="text-muted-foreground">{row.status === "active" ? date(row.renewsAt, language()) : "—"}</bdi>{/snippet}
{#snippet mrrCell(row: Row)}<bdi class="font-medium tabular-nums">{money(subscriptionMrr(row), language())}</bdi>{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Subscriptions")} description={t("Customer plans, renewals, and recurring revenue.")} />
  <Card class="gap-0 py-0!">
    <CardContent class="px-0">
      <dl class="grid grid-cols-2 sm:grid-cols-3">
        {#each metrics as [label, value, detail], index (label)}
          <div class={index === 0 ? "col-span-2 border-b border-border px-5 py-4 sm:col-span-1 sm:border-b-0" : "border-border px-5 py-4 last:border-s sm:border-s"}>
            <dt class="text-muted-foreground">{label}</dt>
            <dd class={["mt-1 font-semibold tracking-tight tabular-nums", index === 0 ? "text-2xl" : "text-xl"]}><bdi>{value}</bdi></dd>
            <dd class="mt-0.5 text-xs text-muted-foreground">{detail}</dd>
          </div>
        {/each}
      </dl>
    </CardContent>
  </Card>
  <DataTable label={t("Subscriptions")} data={rows} {columns} {getRowId} selectable={false}
    search={query.get("q") ?? ""}
    onSearchChange={(q) => router.setQuery({ q, page: null })}
    {filters}
    onFiltersChange={(value) => router.setQuery({ ...Object.fromEntries(filterKeys.map((key) => [key, value[key]?.join(",") || null])), page: null })}
    {sort}
    onSortChange={(value) => router.setQuery({ sort: value ? (value.direction === "descending" ? "-" : "") + value.id : null, page: null })}
    {hiddenColumns}
    onHiddenColumnsChange={(value) => router.setQuery({ hide: value.join(",") })}
    page={Math.max(1, Math.floor(Number(query.get("page")) || 1))}
    onPageChange={(value) => router.setQuery({ page: value > 1 ? String(value) : null })}
    pageSize={pageSizes.includes(requestedSize) ? requestedSize : pageSizes[0]}
    {pageSizes}
    onPageSizeChange={(size) => router.setQuery({ size: String(size), page: null })}
  >
    <TableToolbar searchPlaceholder={t("Search customers")} />
    <TableContent emptyTitle={t("No subscriptions match")} emptyDescription={t("Try another customer name or clear the filters.")} />
    <TableFooter label={t("subscriptions")} />
  </DataTable>
</div>
