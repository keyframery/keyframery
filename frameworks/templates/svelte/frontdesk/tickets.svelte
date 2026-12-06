<script lang="ts">
  import { Download } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { DataTableBulkAction, type DataTableColumnDef } from "$lib/components/keyframery/data-table"

  import type { Ticket } from "./data"
  import { count, when } from "./format"
  import { useLanguage } from "./i18n"
  import { csvCell, downloadText, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { countKey, usePeopleT } from "./people-strings"
  import { useRouter } from "./router.svelte"
  import { can, toaster, useStore } from "./store.svelte"
  import DataTable from "./table.svelte"
  import DataTableBulkBar from "./table-bulk-bar.svelte"
  import DataTableContent from "./table-content.svelte"
  import DataTableFooter from "./table-footer.svelte"
  import DataTableToolbar from "./table-toolbar.svelte"
  import { isTicketActive, ticketSla } from "./ticket-metrics"
  import Priority from "./ticket-priority.svelte"
  import TicketSla from "./ticket-sla.svelte"
  import TicketStatus from "./ticket-status.svelte"
  import { activityOrder, channelLabels, options, priorityLabels, slaLabels, statusLabels, ticketPath, useSlaClock } from "./tickets-kit.svelte"

  const language = useLanguage()
  const store = useStore()
  const t = usePeopleT()
  const router = useRouter()
  const now = useSlaClock()
  const filterKeys = ["status", "priority", "assignee", "sla", "channel"] as const
  const pageSizes = [10, 20, 50]
  const getRowId = (ticket: Ticket) => ticket.id
  const query = $derived(router.query)
  const canExport = $derived(can(store.state, "export:read"))
  const rows = $derived([...store.state.tickets].sort(activityOrder))
  const assignees = $derived(new Map(store.state.team.map((person) => [person.id, person])))
  const requesters = $derived(new Map(store.state.contacts.map((person) => [person.id, person])))
  const companies = $derived(new Map(store.state.companies.map((company) => [company.id, company.name])))
  const slaOf = $derived.by(() => {
    const time = now()
    return (row: Ticket) => ticketSla(row, time)
  })
  const columns: DataTableColumnDef<Ticket>[] = $derived([
    {
      id: "subject", header: t("Ticket"), hideable: false, searchable: true,
      accessor: (row) => `#${row.number} ${row.subject} ${requesters.get(row.contactId)?.name ?? ""} ${companies.get(row.companyId) ?? ""}`,
      sortValue: (row) => row.number,
      cell: subject,
    },
    { id: "status", header: t("Status"), filter: { title: t("Status"), options: options(statusLabels, t) }, cell: status },
    {
      id: "priority", header: t("Priority"), hideBelow: "sm", filter: { title: t("Priority"), options: options(priorityLabels, t) },
      sortValue: (row) => Object.keys(priorityLabels).indexOf(row.priority), cell: priority,
    },
    {
      id: "assignee", header: t("Assignee"), hideBelow: "md",
      accessor: (row) => row.assigneeId ?? "unassigned",
      sortValue: (row) => assignees.get(row.assigneeId ?? "")?.name ?? t("Unassigned"),
      filter: {
        title: t("Assignee"),
        options: [
          { value: "unassigned", label: t("Unassigned") },
          ...[...assignees.values()].filter((person) => rows.some((row) => row.assigneeId === person.id))
            .map((person) => ({ value: person.id, label: person.name })),
        ],
      },
      cell: assignee,
    },
    { id: "sla", header: t("First response SLA"), hideBelow: "sm", accessor: slaOf, filter: { title: t("SLA"), options: options(slaLabels, t) }, cell: sla },
    { id: "channel", header: t("Channel"), hideBelow: "lg", filter: { title: t("Channel"), options: options(channelLabels, t) }, cell: channel },
    { id: "updatedAt", header: t("Updated"), hideBelow: "lg", cell: updated },
  ])
  const sortParam = $derived(query.get("sort") ?? "")
  const sortId = $derived(sortParam.replace(/^-/, ""))
  const sort = $derived(columns.some((column) => column.id === sortId)
    ? { id: sortId, direction: sortParam.startsWith("-") ? "descending" as const : "ascending" as const } : null)
  const filters = $derived(Object.fromEntries(filterKeys.map((key) => [key, query.get(key)?.split(",").filter(Boolean) ?? []])))
  const pageSize = $derived(Number(query.get("size")))
  const page = $derived(Math.max(1, Math.trunc(Number(query.get("page"))) || 1))

  function exportTickets(tickets: Ticket[]) {
    downloadText("larkspur-support-tickets.csv", [
      ["Ticket", "Subject", "Company", "Status", "Priority", "Assignee", "First response SLA", "Channel", "Updated (UTC)"],
      ...tickets.map((row) => [row.number, row.subject, companies.get(row.companyId) ?? "", statusLabels[row.status], priorityLabels[row.priority],
        assignees.get(row.assigneeId ?? "")?.name ?? "Unassigned", slaLabels[ticketSla(row, now())], channelLabels[row.channel], row.updatedAt]),
    ].map((row) => row.map(csvCell).join(",")).join("\r\n"))
    toaster.success(t(countKey(tickets.length, "Exported 1 ticket", "Exported {count} tickets"), { count: count(tickets.length, language()) }))
  }
</script>

{#snippet subject(row: Ticket)}
  <div class="flex min-w-0 flex-col items-start gap-0.5 py-1">
    <InlineLink to={ticketPath(row.id)} class="w-full min-w-0 max-w-80 text-start whitespace-normal" label={t("Ticket {number}: {subject}", { number: row.number, subject: row.subject })}>
      <span class="line-clamp-2 leading-4">{row.subject}</span>
    </InlineLink>
    <span class="max-w-full truncate text-[11.5px] text-muted-foreground">
      <bdi class="tabular-nums">#{row.number}</bdi> · {companies.get(row.companyId) ?? t("Unknown requester")}
    </span>
    <span class="hidden flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-muted-foreground @max-[30rem]/data-table:flex">
      <Priority value={row.priority} />
      {#if ticketSla(row, now()) !== "none"}<TicketSla ticket={row} now={now()} />{/if}
    </span>
  </div>
{/snippet}

{#snippet status(row: Ticket)}<TicketStatus status={row.status} />{/snippet}
{#snippet priority(row: Ticket)}<Priority value={row.priority} />{/snippet}
{#snippet assignee(row: Ticket)}
  {@const person = assignees.get(row.assigneeId ?? "")}
  {#if person}
    <span class="inline-flex items-center gap-2 whitespace-nowrap"><PersonAvatar {person} />{person.name}</span>
  {:else}
    <span class="text-muted-foreground">{t("Unassigned")}</span>
  {/if}
{/snippet}
{#snippet sla(row: Ticket)}<TicketSla ticket={row} now={now()} />{/snippet}
{#snippet channel(row: Ticket)}<span class="text-muted-foreground">{t(channelLabels[row.channel])}</span>{/snippet}
{#snippet updated(row: Ticket)}<bdi><time datetime={row.updatedAt} class="whitespace-nowrap text-muted-foreground tabular-nums">{when(row.updatedAt, language())}</time></bdi>{/snippet}
{#snippet exportAll()}<Button onclick={() => exportTickets(rows)}><Download {...icon} />{t("Export all")}</Button>{/snippet}
{#snippet downloadIcon()}<Download {...icon} />{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Tickets")}
    description={`${t(countKey(rows.length, "1 ticket", "{count} tickets"), { count: count(rows.length, language()) })} · ${t("{count} open or pending", { count: count(rows.filter(isTicketActive).length, language()) })}`}
    actions={canExport ? exportAll : undefined} />
  <DataTable label={t("Tickets")} data={rows} {columns} {getRowId} selectable={canExport}
    search={query.get("q") ?? ""} onSearchChange={(q) => router.setQuery({ q, page: null })}
    {filters}
    onFiltersChange={(next) => router.setQuery({ ...Object.fromEntries(filterKeys.map((key) => [key, next[key]?.join(",") ?? null])), page: null })}
    {sort} onSortChange={(next) => router.setQuery({ sort: next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null })}
    hiddenColumns={(query.get("hide")?.split(",") ?? []).filter((id) => id !== "subject")}
    onHiddenColumnsChange={(next) => router.setQuery({ hide: next.join(",") })}
    {page}
    onPageChange={(next, details) => {
      if (details.reason !== "filter-change" && details.reason !== "page-size-change") router.setQuery({ page: next > 1 ? String(next) : null })
    }}
    pageSize={pageSizes.includes(pageSize) ? pageSize : pageSizes[0]}
    onPageSizeChange={(next) => router.setQuery({ size: next === pageSizes[0] ? null : String(next), page: null })}
    {pageSizes}
  >
    <DataTableToolbar searchPlaceholder={t("Ticket, subject or customer")} />
    <DataTableContent emptyTitle={t("No tickets match")} emptyDescription={t("Try another search or clear a filter.")} />
    {#if canExport}
      <DataTableBulkBar>
        {#snippet actions(ids)}
          <DataTableBulkAction icon={downloadIcon} label={t("Export selected")} onclick={() => exportTickets(rows.filter((row) => ids.includes(row.id)))} />
        {/snippet}
      </DataTableBulkBar>
    {/if}
    <DataTableFooter label={t("tickets")} />
  </DataTable>
</div>
