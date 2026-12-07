<script module lang="ts">
  import type { Company, Member } from "./data"

  type CompanyRow = Company & { owner?: Member; openDeals: number }

  export const companiesPath = "/crm/companies"
  const companyUrl = (id: string) => `${companiesPath}/${encodeURIComponent(id)}`
</script>

<script lang="ts">
  import { Plus } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import type { DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem, MenuSeparator } from "$lib/components/keyframery/menu"

  import CompanyIcon from "./crm-company-icon.svelte"
  import CompanySheet, { companyStatuses } from "./crm-company-sheet.svelte"
  import CompanyStatus from "./crm-company-status.svelte"
  import CrmDeleteDialog from "./crm-delete-dialog.svelte"
  import { counted } from "./crm-strings"
  import { useTableQuery } from "./crm-table-query.svelte"
  import { count } from "./format"
  import { translate, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, toaster, useStore } from "./store.svelte"
  import DataTable from "./table.svelte"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const filterKeys = ["status", "industry"] as const
  const getRowId = (row: CompanyRow) => row.id
  let workspace = $derived(store.state)
  let canEdit = $derived(can(workspace, "crm:write"))
  let sheetOpen = $state(false)
  let editing = $state.raw<Company>()
  let deleting = $state.raw<Company | null>(null)

  let rows = $derived.by(() => {
    const openStages = new Set(workspace.dealStages.filter((stage) => stage.kind === "open").map((stage) => stage.id))
    const dealsByCompany = new Map<string, number>()
    for (const deal of workspace.deals) {
      if (openStages.has(deal.stageId)) dealsByCompany.set(deal.companyId, (dealsByCompany.get(deal.companyId) ?? 0) + 1)
    }
    return workspace.companies.map((company): CompanyRow => ({
      ...company,
      owner: workspace.team.find((person) => person.id === company.ownerId),
      openDeals: dealsByCompany.get(company.id) ?? 0,
    }))
  })
  let columns = $derived<DataTableColumnDef<CompanyRow>[]>([
    {
      id: "name", header: t("Company"), accessor: (row) => `${row.name} ${row.domain}`,
      sortValue: (row) => row.name, searchable: true, hideable: false, cell: nameCell,
    },
    {
      id: "status", header: t("Status"),
      filter: { options: Object.entries(companyStatuses).map(([value, label]) => ({ value, label: t(label) })) },
      cell: statusCell,
    },
    {
      id: "industry", header: t("Specialty"), searchable: true, hideBelow: "md",
      filter: { options: [...new Set(rows.map((row) => row.industry))].sort().map((value) => ({ value, label: translate(t.language, value) })) },
      /* The stored specialty filters; search also matches the name the reader sees. */
      accessor: (row) => [row.industry, translate(t.language, row.industry)],
      sortValue: (row) => translate(t.language, row.industry),
      cell: industryCell,
    },
    {
      id: "location", header: t("Location"), hideBelow: "lg", searchable: true,
      accessor: ({ address }) => [address.city, address.region].filter(Boolean).join(", "),
    },
    {
      id: "owner", header: t("Owner"), hideBelow: "md", accessor: (row) => row.owner?.name ?? "", cell: ownerCell,
    },
    { id: "openDeals", header: t("Open deals"), align: "end", hideBelow: "sm", class: "tabular-nums", cell: openDealsCell },
  ])
  const tableQuery = useTableQuery(() => columns, { filterKeys, defaultSort: { id: "name", direction: "ascending" } })

  function openSheet(company?: Company) {
    editing = company
    sheetOpen = true
  }

  function remove(company: Company) {
    try {
      store.actions.deleteCompany(company.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The company could not be deleted."))
    }
  }
</script>

{#snippet nameCell(row: CompanyRow)}
  <span class="flex min-w-0 items-center gap-2.5">
    <CompanyIcon />
    <span class="flex min-w-0 flex-col items-start">
      <InlineLink to={companyUrl(row.id)} class="whitespace-normal text-start">{row.name}</InlineLink>
      <span class="text-[12px] text-muted-foreground" dir="ltr">{row.domain}</span>
    </span>
  </span>
{/snippet}
{#snippet industryCell(row: CompanyRow)}{translate(t.language, row.industry)}{/snippet}
{#snippet openDealsCell(row: CompanyRow)}<bdi>{count(row.openDeals, t.language)}</bdi>{/snippet}
{#snippet statusCell(row: CompanyRow)}<CompanyStatus status={row.status} />{/snippet}
{#snippet ownerCell({ owner }: CompanyRow)}
  {#if owner}<span class="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span>{:else}—{/if}
{/snippet}
{#snippet addAction()}<Button variant="primary" onclick={() => openSheet()}><Plus {...icon} />{t("Add company")}</Button>{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Companies")}
    description={counted(t, rows.length, "{count} company in your workspace", "{count} companies in your workspace")}
    actions={canEdit ? addAction : undefined} />
  <DataTable label={t("Companies")} class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
    data={rows} {columns} {getRowId} selectable={false} {...tableQuery.table}
    searchPlaceholder={t("Search companies")} emptyTitle={t("No companies found")} emptyDescription={t("Try a different name or clear your filters.")}>
    {#snippet rowActions(row: CompanyRow)}
      {@const link = linkProps(router, companyUrl(row.id))}
      <MenuItem value="open" onclick={link.onclick}>
        {#snippet render({ props })}<a {...props} href={link.href}>{t("Open company")}</a>{/snippet}
      </MenuItem>
      {#if canEdit}
        <MenuItem value="edit" onclick={() => openSheet(row)}>{t("Edit company")}</MenuItem>
        <MenuSeparator />
        <MenuItem value="delete" destructive onclick={() => { deleting = row }}>{t("Delete")}</MenuItem>
      {/if}
    {/snippet}
  </DataTable>
  {#if canEdit}
    <CompanySheet company={editing} open={sheetOpen} onClose={() => { sheetOpen = false }}
      onCreate={(company) => router.navigate(companyUrl(company.id))} />
    <CrmDeleteDialog name={deleting?.name ?? null}
      description={t("Its contacts and leads stay in the CRM without a company. A company with deals, invoices, subscriptions or tickets can't be deleted.")}
      onConfirm={() => { if (deleting) remove(deleting) }} onClose={() => { deleting = null }} />
  {/if}
</div>
