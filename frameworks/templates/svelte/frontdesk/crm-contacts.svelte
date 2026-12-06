<script module lang="ts">
  import type { Contact, Member } from "./data"

  type Row = Contact & { companyName: string; owner?: Member }

  export const contactsPath = "/crm/contacts"
  const contactPath = (id: string) => `${contactsPath}/${encodeURIComponent(id)}`
</script>

<script lang="ts">
  import { Download, UserRoundCheck, UserRoundMinus, UserRoundPlus } from "@lucide/svelte"
  import { filterRows, searchRows, sortRows } from "$lib/components/keyframery/core/data-table-core"
  import {
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  } from "$lib/components/keyframery/alert-dialog"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { DataTableBulkAction, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem } from "$lib/components/keyframery/menu"

  import ContactBadge from "./crm-contact-badge.svelte"
  import ContactSheet from "./crm-contact-sheet.svelte"
  import { counted, fill, type Translate } from "./crm-strings"
  import { useTableQuery } from "./crm-table-query.svelte"
  import { count, date } from "./format"
  import { translate, useLanguage, useT } from "./i18n"
  import { csvCell, downloadText, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, toaster, useStore } from "./store.svelte"
  import DataTable from "./table.svelte"

  const filterKeys = ["status", "company", "tags"] as const
  const phoneLike = /^\+?[\d\s().-]+$/
  const PHONE_COLUMN = 2

  function exportContacts(rows: Row[], t: Translate) {
    if (!rows.length) {
      toaster.info(t("No contacts match these filters"))
      return
    }
    const header = ["Name", "Email", "Phone", "Job title", "Company", "Owner", "Status", "Tags", "Added (UTC)"]
    const values = rows.map((row) => [
      row.name, row.email, row.phone ?? "", row.title, row.companyName, row.owner?.name ?? "",
      row.status, row.tags.join("; "), row.createdAt.slice(0, 10),
    ])
    const cell = (value: string, column: number) => {
      // Exempt genuine phone numbers from the contact-specific check. The shared encoder still protects CSV cells.
      const text = value.replace(/\r\n?/g, "\n")
      const phone = column === PHONE_COLUMN && phoneLike.test(text)
      return csvCell(/^\s*[=+@-]/.test(text) && !phone ? `'${text}` : text)
    }
    const file = `larkspur-contacts-${rows.length}.csv`
    downloadText(file, [header, ...values].map((row) => row.map((value, column) => cell(value, column)).join(",")).join("\r\n") + "\r\n")
    toaster.success(counted(t, rows.length, "Exported {count} contact", "Exported {count} contacts"), { description: file })
  }

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  let workspace = $derived(store.state)
  let canEdit = $derived(can(workspace, "crm:write"))
  let canExport = $derived(can(workspace, "export:read"))
  let sheetOpen = $state(false)
  let editing = $state.raw<Contact>()
  let deactivating = $state.raw<Row[] | null>(null)
  const getRowId = (row: Row) => row.id

  let rows = $derived.by<Row[]>(() => {
    const companies = new Map(workspace.companies.map((company) => [company.id, company.name]))
    const owners = new Map(workspace.team.map((member) => [member.id, member]))
    return workspace.contacts.map((contact) => ({
      ...contact, companyName: companies.get(contact.companyId ?? "") ?? "", owner: owners.get(contact.ownerId),
    }))
  })
  let columns = $derived<DataTableColumnDef<Row>[]>([
    {
      id: "name", header: t("Contact"),
      accessor: (row) => `${row.name} ${row.email} ${row.phone ?? ""} ${row.title} ${row.companyName}`,
      sortValue: (row) => row.name, searchable: true, hideable: false, cell: nameCell,
    },
    {
      id: "company", header: t("Company"), accessor: (row) => row.companyId ?? "none",
      sortValue: (row) => row.companyName, hideBelow: "sm",
      filter: { options: [
        ...[...workspace.companies].sort((a, b) => a.name.localeCompare(b.name)).map((row) => ({ value: row.id, label: row.name })),
        { value: "none", label: t("No company") },
      ] },
      cell: companyCell,
    },
    { id: "title", header: t("Job title"), hideBelow: "lg", cell: titleCell },
    { id: "owner", header: t("Owner"), accessor: (row) => row.owner?.name ?? "", hideBelow: "md", cell: ownerCell },
    {
      id: "status", header: t("Status"),
      filter: { options: [{ value: "active", label: t("Active") }, { value: "inactive", label: t("Inactive") }] },
      cell: statusCell,
    },
    {
      id: "tags", header: t("Tags"), hideBelow: "lg",
      filter: { options: [...new Set(rows.flatMap((row) => row.tags))].sort().map((value) => ({ value, label: translate(language(), value) })) },
      cell: tagsCell,
    },
    { id: "added", header: t("Added"), accessor: (row) => row.createdAt, hideBelow: "lg", cell: addedCell },
  ])
  const tableQuery = useTableQuery(() => columns, { filterKeys, defaultSort: { id: "name", direction: "ascending" } })
  let visible = $derived(sortRows(filterRows(searchRows(rows, columns, tableQuery.search), columns, tableQuery.filters), columns, tableQuery.sort))
  let visibleIds = $derived(new Set(visible.map((row) => row.id)))
  let selected = $derived(tableQuery.selected.filter((id) => visibleIds.has(id)))
  let companyCount = $derived(new Set(rows.map((row) => row.companyId).filter(Boolean)).size)
  let contactCount = $derived(counted(t, rows.length, "{count} contact", "{count} contacts"))
  let contactDescription = $derived(companyCount
    ? fill(t("{contacts} across {companies}"), { contacts: contactCount, companies: counted(t, companyCount, "{count} company", "{count} companies") })
    : contactCount)

  function statusChange(ids: string[], status: Contact["status"]) {
    try {
      store.actions.setContactsStatus(ids, status)
      deactivating = null
      tableQuery.setSelected([])
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The contacts could not be updated."))
    }
  }

  function openSheet(contact?: Contact) {
    editing = contact
    sheetOpen = true
  }
</script>

{#snippet nameCell(row: Row)}
  <span class="flex min-w-0 items-center gap-2.5">
    <PersonAvatar person={row} size="md" />
    <span class="flex min-w-0 max-w-56 flex-col gap-0.5 @max-[30rem]/data-table:max-w-32">
      <InlineLink to={contactPath(row.id)} class="min-w-0 max-w-full self-start"><span class="truncate">{row.name}</span></InlineLink>
      <bdi class="block truncate text-[12px] text-muted-foreground">{row.email}</bdi>
    </span>
  </span>
{/snippet}
{#snippet companyCell(row: Row)}
  {#if row.companyId && row.companyName}
    <InlineLink to={`/crm/companies/${encodeURIComponent(row.companyId)}`} class="font-medium">{row.companyName}</InlineLink>
  {:else}
    <span class="text-muted-foreground">{t("Unlinked")}</span>
  {/if}
{/snippet}
{#snippet titleCell(row: Row)}<span class="text-muted-foreground">{row.title ? translate(language(), row.title) : "—"}</span>{/snippet}
{#snippet ownerCell(row: Row)}
  <span class="flex items-center gap-2">
    {#if row.owner}<PersonAvatar person={row.owner} />{/if}
    <span>{row.owner?.name ?? t("Unassigned")}</span>
  </span>
{/snippet}
{#snippet statusCell(row: Row)}<ContactBadge status={row.status} />{/snippet}
{#snippet tagsCell(row: Row)}
  <span class="flex max-w-48 flex-wrap gap-1 break-words whitespace-normal">
    {#each row.tags as tag (tag)}
      <Badge variant="outline" class="max-w-full"><span class="truncate">{translate(language(), tag)}</span></Badge>
    {/each}
  </span>
{/snippet}
{#snippet addedCell(row: Row)}<time datetime={row.createdAt} class="text-muted-foreground"><bdi>{date(row.createdAt, language())}</bdi></time>{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Contacts")}>
    {#snippet description()}<bdi>{contactDescription}</bdi>{/snippet}
    {#snippet actions()}
      {#if canExport}<Button onclick={() => exportContacts(visible, t)}><Download {...icon} />{t("Export")}</Button>{/if}
      {#if canEdit}<Button variant="primary" onclick={() => openSheet()}><UserRoundPlus {...icon} />{t("Add contact")}</Button>{/if}
    {/snippet}
  </PageHeader>
  <DataTable label={t("Contacts")} data={rows} {columns} {getRowId}
    class="min-w-0 [--data-table-row-height:var(--fd-row-tall)]" selectable={canEdit || canExport}
    searchPlaceholder={t("Search contacts")} {...tableQuery.table} {selected}
    onSelectedChange={(next) => tableQuery.setSelected(next.filter((id) => visibleIds.has(id)))}
    emptyTitle={t("No contacts match")} emptyDescription={t("Try another name or clear the filters.")}>
    {#snippet rowActions(row: Row)}
      {@const link = linkProps(router, contactPath(row.id))}
      <MenuItem value="open" onclick={link.onclick}>
        {#snippet render({ props })}<a {...props} href={link.href}>{t("View contact")}</a>{/snippet}
      </MenuItem>
      {#if canEdit}<MenuItem value="edit" onclick={() => openSheet(row)}>{t("Edit contact")}</MenuItem>{/if}
    {/snippet}
    {#snippet bulkActions(ids: string[])}
      {@const chosen = visible.filter((row) => ids.includes(row.id))}
      {@const active = chosen.filter((row) => row.status === "active")}
      {@const inactive = chosen.filter((row) => row.status === "inactive")}
      {#if canExport}
        <DataTableBulkAction label={t("Export selected")} aria-label={t("Export selected")} onclick={() => exportContacts(chosen, t)}>
          {#snippet icon()}<Download size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
        </DataTableBulkAction>
      {/if}
      {#if canEdit}
        <DataTableBulkAction label={t("Activate")} aria-label={t("Activate")} disabled={!inactive.length} onclick={() => statusChange(inactive.map((row) => row.id), "active")}>
          {#snippet icon()}<UserRoundCheck size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
        </DataTableBulkAction>
        <DataTableBulkAction label={t("Deactivate")} aria-label={t("Deactivate")} disabled={!active.length} onclick={() => { deactivating = active }}>
          {#snippet icon()}<UserRoundMinus size={16} strokeWidth={1.75} aria-hidden="true" />{/snippet}
        </DataTableBulkAction>
      {/if}
    {/snippet}
  </DataTable>
  {#if canEdit}
    <ContactSheet contact={editing} open={sheetOpen} onClose={() => { sheetOpen = false }}
      onCreate={(contact) => router.navigate(contactPath(contact.id))} />
    <AlertDialog open={!!deactivating} onOpenChange={(open) => { if (!open) deactivating = null }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{deactivating?.length === 1
            ? fill(t("Deactivate {name}?"), { name: deactivating[0].name })
            : fill(t("Deactivate {count} contacts?"), { count: count(deactivating?.length ?? 0, language()) })}</AlertDialogTitle>
          <AlertDialogDescription>{t("These contacts will appear as inactive. You can activate them again from the contacts table.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <Button variant="destructive" data-agent-confirm={`Deactivates ${deactivating?.map((row) => row.name).join(", ") ?? ""}`}
            onclick={() => { if (deactivating) statusChange(deactivating.map((row) => row.id), "inactive") }}>{t("Deactivate")}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  {/if}
</div>
