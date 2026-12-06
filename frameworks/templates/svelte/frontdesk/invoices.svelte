<script lang="ts">
  import { Plus } from "@lucide/svelte"

  import { Card } from "$lib/components/keyframery/card"
  import type { DataTableColumnDef } from "$lib/components/keyframery/data-table"

  import type { Invoice } from "./data"
  import { count, date, money } from "./format"
  import InvoiceStatus from "./invoice-status.svelte"
  import { invoicePath, invoicesPath, isOutstanding } from "./invoice-paths"
  import { icon, InlineLink, pageStack, PageHeader } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { countKey, invoiceStatuses, usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import TableContent from "./table-content.svelte"
  import TableFooter from "./table-footer.svelte"
  import TableToolbar from "./table-toolbar.svelte"
  import DataTable from "./table.svelte"

  type Row = Invoice & { companyName: string }

  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()

  const pageSizes = [10, 25, 50]
  let q = $derived(router.query)
  let language = $derived(store.state.appearance.language)
  let names = $derived(new Map(store.state.companies.map((company) => [company.id, company.name])))
  let rows: Row[] = $derived(store.state.invoices.map((invoice) => ({
    ...invoice, companyName: names.get(invoice.companyId) ?? t("Former client"),
  })))
  let columns: DataTableColumnDef<Row>[] = $derived([
    {
      id: "number", header: t("Invoice"), searchable: true, hideable: false, sticky: true,
      sortValue: (invoice) => Number(invoice.number.replace(/^INV-/, "")) || invoice.number,
      cell: numberCell,
    },
    { id: "companyName", header: t("Client"), searchable: true, hideBelow: "sm", cell: companyCell },
    { id: "issuedAt", header: t("Issued"), hideBelow: "lg", cell: issuedCell },
    { id: "dueAt", header: t("Due date"), hideBelow: "md", cell: dueCell },
    {
      id: "status", header: t("Status"),
      filter: { title: t("Status"), options: Object.entries(invoiceStatuses).map(([value, label]) => ({ value, label: t(label) })) },
      cell: statusCell,
    },
    { id: "total", header: t("Total"), align: "end", cell: totalCell },
  ])
  let summary = $derived([
    { label: t("Outstanding"), invoices: rows.filter(isOutstanding) },
    { label: t("Overdue"), invoices: rows.filter((invoice) => invoice.status === "overdue") },
    { label: t("Collected"), invoices: rows.filter((invoice) => invoice.status === "paid") },
  ])
  let sortParam = $derived(q.get("sort") ?? "-number")
  let sortId = $derived(sortParam.replace(/^-/, ""))
  let sort = $derived(columns.some((column) => column.id === sortId)
    ? { id: sortId, direction: sortParam.startsWith("-") ? "descending" as const : "ascending" as const }
    : { id: "number", direction: "descending" as const })
  let filters = $derived({ status: q.get("status")?.split(",").filter((value) => Object.hasOwn(invoiceStatuses, value)) ?? [] })
  let hiddenColumns = $derived(q.get("hidden")?.split(",").filter(Boolean) ?? [])
  let requestedSize = $derived(Number(q.get("size")))
</script>

{#snippet numberCell(invoice: Row)}
  <div class="grid justify-items-start @max-[30rem]/data-table:py-1">
    <InlineLink to={invoicePath(invoice)}><bdi>{invoice.number}</bdi></InlineLink>
    <span dir="auto" class="hidden max-w-36 truncate text-[11px] text-muted-foreground @max-[30rem]/data-table:block">{invoice.companyName}</span>
  </div>
{/snippet}
{#snippet companyCell(invoice: Row)}<span class="text-muted-foreground">{invoice.companyName}</span>{/snippet}
{#snippet issuedCell(invoice: Row)}<bdi class="text-muted-foreground">{date(invoice.issuedAt, language)}</bdi>{/snippet}
{#snippet dueCell(invoice: Row)}<bdi class="text-muted-foreground">{date(invoice.dueAt, language)}</bdi>{/snippet}
{#snippet statusCell(invoice: Row)}<InvoiceStatus status={invoice.status} />{/snippet}
{#snippet totalCell(invoice: Row)}<bdi class="font-medium">{money(invoice.total, language)}</bdi>{/snippet}
{#snippet actions()}
  <LinkButton variant="primary" link={linkProps(router, invoicesPath + "/new")}><Plus {...icon} />{t("Create invoice")}</LinkButton>
{/snippet}

<div class={pageStack}>
  <PageHeader
    title={t("Invoices")}
    description={t("Track client bills and payments across your workspace.")}
    actions={router.canOpen(invoicesPath + "/new") ? actions : undefined}
  />
  <Card style="padding-block:0">
    <dl class="m-0 grid grid-cols-3 divide-x divide-border rtl:divide-x-reverse">
      {#each summary as { label, invoices } (label)}
        <div class="flex min-w-0 flex-col gap-1 px-3 py-3 sm:gap-1.5 sm:px-5 sm:py-4">
          <dt class="text-xs text-muted-foreground sm:text-[13px]">{label}</dt>
          <dd class="text-sm font-semibold tracking-tight tabular-nums sm:text-2xl"><bdi>{money(invoices.reduce((sum, invoice) => sum + invoice.total, 0), language)}</bdi></dd>
          <dd class="text-xs text-muted-foreground">{t(countKey(invoices.length, "1 invoice", "{count} invoices"), { count: count(invoices.length, language) })}</dd>
        </div>
      {/each}
    </dl>
  </Card>
  <DataTable label={t("Invoices")} data={rows} {columns} selectable={false}
    search={q.get("q") ?? ""}
    onSearchChange={(value) => router.setQuery({ q: value, page: null })}
    {filters}
    onFiltersChange={(value) => router.setQuery({ status: value.status?.join(",") ?? null, page: null })}
    {sort}
    onSortChange={(value) => router.setQuery({ sort: value ? (value.direction === "descending" ? "-" : "") + value.id : null, page: null })}
    page={Math.max(1, Number(q.get("page")) || 1)}
    onPageChange={(value) => router.setQuery({ page: value > 1 ? String(value) : null })}
    {hiddenColumns}
    onHiddenColumnsChange={(value) => router.setQuery({ hidden: value.join(",") })}
    pageSize={pageSizes.includes(requestedSize) ? requestedSize : pageSizes[0]}
    onPageSizeChange={(value) => router.setQuery({ size: value === pageSizes[0] ? null : String(value), page: null })}
    {pageSizes}
  >
    <TableToolbar searchPlaceholder={t("Search invoices or clients")} />
    <TableContent emptyTitle={t("No matching invoices")} emptyDescription={t("Try a different search or clear the status filter.")} />
    <TableFooter label={t("invoices")} />
  </DataTable>
</div>
