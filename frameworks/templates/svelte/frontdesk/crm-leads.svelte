<script lang="ts">
  import { UserRoundPlus } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import type { DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem, MenuSeparator } from "$lib/components/keyframery/menu"

  import CrmDeleteDialog from "./crm-delete-dialog.svelte"
  import ConvertLeadDialog from "./crm-lead-convert.svelte"
  import { leadSources, leadStatuses, leadUrl } from "./crm-lead-fields"
  import { useQualify } from "./crm-lead-qualify"
  import LeadSheet from "./crm-lead-sheet.svelte"
  import LeadStatus from "./crm-lead-status.svelte"
  import { counted } from "./crm-strings"
  import { useTableQuery } from "./crm-table-query.svelte"
  import type { Lead, Member } from "./data"
  import { date } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, toaster, useStore } from "./store.svelte"
  import DataTable from "./table.svelte"

  type LeadRow = Lead & { owner?: Member }
  const qualifiable = new Set<Lead["status"]>(["new", "contacted", "unqualified"])
  const language = useLanguage()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const qualify = useQualify()
  let canEdit = $derived(can(store.state, "crm:write"))
  let adding = $state(false)
  let converting = $state.raw<Lead | null>(null)
  let convertOpen = $state(false)
  let deleting = $state.raw<Lead | null>(null)
  let rows = $derived(store.state.leads.map((lead): LeadRow => ({
    ...lead, owner: store.state.team.find((person) => person.id === lead.ownerId),
  })))
  let columns: DataTableColumnDef<LeadRow>[] = $derived([
    {
      id: "name", header: t("Lead"), accessor: (row) => `${row.name} ${row.email} ${row.company}`,
      sortValue: (row) => row.name, searchable: true, hideable: false, cell: name,
    },
    {
      id: "status", header: t("Status"), cell: status,
      filter: { options: Object.entries(leadStatuses).map(([value, label]) => ({ value, label: t(label) })) },
    },
    {
      id: "source", header: t("Source"), hideBelow: "md", cell: source,
      filter: { options: Object.entries(leadSources).map(([value, label]) => ({ value, label: t(label) })) },
    },
    { id: "owner", header: t("Owner"), hideBelow: "lg", accessor: (row) => row.owner?.name ?? "", cell: owner },
    { id: "createdAt", header: t("Added"), hideBelow: "sm", cell: added },
  ])
  const tableQuery = useTableQuery(() => columns, { filterKeys: ["status", "source"], defaultSort: { id: "createdAt", direction: "descending" } })

  function remove() {
    if (!deleting) return
    try {
      store.actions.deleteLead(deleting.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The lead could not be deleted."))
    }
  }
</script>

{#snippet name(row: LeadRow)}
  <span class="flex min-w-0 items-center gap-2.5">
    <PersonAvatar person={row} size="md" />
    <span class="flex min-w-0 flex-col items-start">
      <InlineLink to={leadUrl(row.id)} class="whitespace-normal text-start">{row.name}</InlineLink>
      <span class="text-[12px] text-muted-foreground">{row.company}</span>
    </span>
  </span>
{/snippet}
{#snippet status(row: LeadRow)}<LeadStatus status={row.status} />{/snippet}
{#snippet source(row: LeadRow)}{t(leadSources[row.source])}{/snippet}
{#snippet owner(row: LeadRow)}
  {#if row.owner}<span class="flex items-center gap-2"><PersonAvatar person={row.owner} />{row.owner.name}</span>
  {:else}—{/if}
{/snippet}
{#snippet added(row: LeadRow)}<time datetime={row.createdAt}>{date(row.createdAt, language())}</time>{/snippet}
{#snippet rowActions(row: LeadRow)}
  {@const link = linkProps(router, leadUrl(row.id))}
  <MenuItem value="open" onclick={link.onclick}>
    {#snippet render({ props })}<a {...props} href={link.href}>{t("Open lead")}</a>{/snippet}
  </MenuItem>
  {#if canEdit}
    {#if qualifiable.has(row.status)}<MenuItem value="qualify" onclick={() => qualify(row.id)}>{t("Qualify")}</MenuItem>{/if}
    {#if row.status === "qualified"}
      <MenuItem value="convert" onclick={() => { converting = row; convertOpen = true }}>{t("Convert")}</MenuItem>
    {/if}
    <MenuSeparator />
    <MenuItem value="delete" destructive onclick={() => { deleting = row }}>{t("Delete")}</MenuItem>
  {/if}
{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Leads")} description={counted(t, rows.length, "{count} lead in your workspace", "{count} leads in your workspace")}>
    {#snippet actions()}
      {#if canEdit}<Button variant="primary" onclick={() => { adding = true }}><UserRoundPlus {...icon} />{t("Add lead")}</Button>{/if}
    {/snippet}
  </PageHeader>
  <DataTable label={t("Leads")} class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
    data={rows} {columns} selectable={false} {...tableQuery.table} {rowActions}
    searchPlaceholder={t("Search leads")} emptyTitle={t("No leads found")} emptyDescription={t("Try a different search or clear your filters.")} />
  {#if canEdit}
    <LeadSheet open={adding} onClose={() => { adding = false }} />
    {#if converting}<ConvertLeadDialog lead={converting} open={convertOpen} onOpenChange={(open) => { convertOpen = open }} />{/if}
    <CrmDeleteDialog name={deleting?.name ?? null}
      description={t(deleting?.status === "converted" ? "The contact and deal made from this lead stay in the CRM." : "The inquiry and its notes are removed from the leads list.")}
      onConfirm={remove} onClose={() => { deleting = null }} />
  {/if}
</div>
