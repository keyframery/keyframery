"use client"

import { Download, UserRoundCheck, UserRoundMinus, UserRoundPlus } from "lucide-react"
import * as React from "react"

import { filterRows, searchRows, sortRows, type DataTableSort } from "@/components/core/data-table"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTableBulkAction, type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable } from "./table"
import { MenuItem } from "@/components/ui/menu"

import { ContactBadge, ContactDetailPage } from "./crm-contact-detail"
import { ContactSheet } from "./crm-contact-sheet"
import { counted, fill, type Translate } from "./crm-strings"
import { useTableQuery } from "./crm-table-query"
import type { Contact, Member } from "./data"
import { count, date } from "./format"
import { translate, useLanguage, useT } from "./i18n"
import { csvCell, downloadText, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, toaster, useStore } from "./store"

const path = "/crm/contacts"
const contactPath = (id: string) => `${path}/${encodeURIComponent(id)}`
const filterKeys = ["status", "company", "tags"] as const

type Row = Contact & { companyName: string; owner?: Member }

/** A phone number stays as typed: the formula guard below would otherwise prefix "+1 …" with an apostrophe. */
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
    // Keep user-entered values as text in spreadsheet apps; only the Phone column may start with "+".
    const text = value.replace(/\r\n?/g, "\n")
    const phone = column === PHONE_COLUMN && phoneLike.test(text)
    return csvCell(/^\s*[=+@-]/.test(text) && !phone ? `'${text}` : text)
  }
  const file = `larkspur-contacts-${rows.length}.csv`
  downloadText(file, [header, ...values].map((row) => row.map((value, column) => cell(value, column)).join(",")).join("\r\n") + "\r\n")
  toaster.success(counted(t, rows.length, "Exported {count} contact", "Exported {count} contacts"), { description: file })
}

function ContactsPage() {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const canEdit = can(state, "crm:write")
  const canExport = can(state, "export:read")
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Contact>()
  const [deactivating, setDeactivating] = React.useState<Row[] | null>(null)
  const rows = React.useMemo<Row[]>(() => {
    const companies = new Map(state.companies.map((company) => [company.id, company.name]))
    const owners = new Map(state.team.map((member) => [member.id, member]))
    return state.contacts.map((contact) => ({
      ...contact, companyName: companies.get(contact.companyId ?? "") ?? "", owner: owners.get(contact.ownerId),
    }))
  }, [state.companies, state.contacts, state.team])
  const columns = React.useMemo<DataTableColumnDef<Row>[]>(() => [
    {
      id: "name",
      header: t("Contact"),
      accessor: (row) => `${row.name} ${row.email} ${row.phone ?? ""} ${row.title} ${row.companyName}`,
      sortValue: (row) => row.name,
      searchable: true,
      hideable: false,
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <PersonAvatar person={row} size="md" />
          <span className="flex min-w-0 max-w-56 flex-col gap-0.5 @max-[30rem]/data-table:max-w-32">
            <InlineLink to={contactPath(row.id)} className="min-w-0 max-w-full self-start">
              <span className="truncate">{row.name}</span>
            </InlineLink>
            <bdi className="block truncate text-[12px] text-muted-foreground">{row.email}</bdi>
          </span>
        </span>
      ),
    },
    {
      id: "company",
      header: t("Company"),
      accessor: (row) => row.companyId ?? "none",
      sortValue: (row) => row.companyName,
      hideBelow: "sm",
      filter: { options: [
        ...[...state.companies].sort((a, b) => a.name.localeCompare(b.name)).map((row) => ({ value: row.id, label: row.name })),
        { value: "none", label: t("No company") },
      ] },
      cell: (row) => row.companyId && row.companyName
        ? <InlineLink to={`/crm/companies/${encodeURIComponent(row.companyId)}`} className="font-medium">{row.companyName}</InlineLink>
        : <span className="text-muted-foreground">{t("Unlinked")}</span>,
    },
    {
      id: "title",
      header: t("Job title"),
      hideBelow: "lg",
      cell: (row) => <span className="text-muted-foreground">{row.title ? translate(language, row.title) : "—"}</span>,
    },
    {
      id: "owner",
      header: t("Owner"),
      accessor: (row) => row.owner?.name ?? "",
      hideBelow: "md",
      cell: (row) => (
        <span className="flex items-center gap-2">
          {row.owner && <PersonAvatar person={row.owner} />}
          <span>{row.owner?.name ?? t("Unassigned")}</span>
        </span>
      ),
    },
    {
      id: "status",
      header: t("Status"),
      filter: { options: [{ value: "active", label: t("Active") }, { value: "inactive", label: t("Inactive") }] },
      cell: (row) => <ContactBadge status={row.status} />,
    },
    {
      id: "tags",
      header: t("Tags"),
      hideBelow: "lg",
      filter: { options: [...new Set(rows.flatMap((row) => row.tags))].sort().map((value) => ({ value, label: translate(language, value) })) },
      cell: (row) => (
        <span className="flex max-w-48 flex-wrap gap-1 break-words whitespace-normal">
          {row.tags.map((tag) => <Badge key={tag} variant="outline" className="max-w-full"><span className="truncate">{translate(language, tag)}</span></Badge>)}
        </span>
      ),
    },
    {
      id: "added",
      header: t("Added"),
      accessor: (row) => row.createdAt,
      hideBelow: "lg",
      cell: (row) => <time dateTime={row.createdAt} className="text-muted-foreground"><bdi>{date(row.createdAt, language)}</bdi></time>,
    },
  ], [rows, state.companies, language, t])

  const tableQuery = useTableQuery(columns, { filterKeys, defaultSort: { id: "name", direction: "ascending" } })
  // Bulk actions and Export selected only act on contacts the current search and filters show.
  const visible = sortRows(filterRows(searchRows(rows, columns, tableQuery.search), columns, tableQuery.filters), columns, tableQuery.sort)
  const visibleIds = new Set(visible.map((row) => row.id))
  const selected = tableQuery.selected.filter((id) => visibleIds.has(id))

  const statusChange = (ids: string[], status: Contact["status"]) => {
    try {
      actions.setContactsStatus(ids, status)
      setDeactivating(null)
      tableQuery.setSelected([])
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The contacts could not be updated."))
    }
  }
  const openSheet = (contact?: Contact) => {
    setEditing(contact)
    setSheetOpen(true)
  }
  const companyCount = new Set(rows.map((row) => row.companyId).filter(Boolean)).size
  const contactCount = counted(t, rows.length, "{count} contact", "{count} contacts")
  const description = companyCount
    ? fill(t("{contacts} across {companies}"), { contacts: contactCount, companies: counted(t, companyCount, "{count} company", "{count} companies") })
    : contactCount

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Contacts")}
        description={<bdi>{description}</bdi>}
        actions={
          <>
            {canExport && (
              <Button onClick={() => exportContacts(visible, t)}>
                <Download {...icon} />{t("Export")}
              </Button>
            )}
            {canEdit && <Button variant="primary" onClick={() => openSheet()}><UserRoundPlus {...icon} />{t("Add contact")}</Button>}
          </>
        }
      />
      <DataTable
        label={t("Contacts")}
        data={rows}
        columns={columns}
        className="min-w-0 [--data-table-row-height:var(--fd-row-tall)]"
        selectable={canEdit || canExport}
        searchPlaceholder={t("Search contacts")}
        {...tableQuery.table}
        selected={selected}
        onSelectedChange={(next) => tableQuery.setSelected(next.filter((id) => visibleIds.has(id)))}
        emptyTitle={t("No contacts match")}
        emptyDescription={t("Try another name or clear the filters.")}
        rowActions={(row) => (
          <>
            <MenuItem value="open" render={<a {...linkProps(router, contactPath(row.id))} />}>{t("View contact")}</MenuItem>
            {canEdit && <MenuItem value="edit" onClick={() => openSheet(row)}>{t("Edit contact")}</MenuItem>}
          </>
        )}
        bulkActions={(ids) => {
          const chosen = visible.filter((row) => ids.includes(row.id))
          const active = chosen.filter((row) => row.status === "active")
          const inactive = chosen.filter((row) => row.status === "inactive")
          return (
            <>
              {canExport && <DataTableBulkAction icon={<Download {...icon} />} label={t("Export selected")} aria-label={t("Export selected")} onClick={() => exportContacts(chosen, t)} />}
              {canEdit && (
                <>
                  <DataTableBulkAction icon={<UserRoundCheck {...icon} />} label={t("Activate")} aria-label={t("Activate")} disabled={!inactive.length}
                    onClick={() => statusChange(inactive.map((row) => row.id), "active")} />
                  <DataTableBulkAction icon={<UserRoundMinus {...icon} />} label={t("Deactivate")} aria-label={t("Deactivate")} disabled={!active.length}
                    onClick={() => setDeactivating(active)} />
                </>
              )}
            </>
          )
        }}
      />
      {canEdit && (
        <>
          <ContactSheet contact={editing} open={sheetOpen} onClose={() => setSheetOpen(false)}
            onCreate={(contact) => router.navigate(contactPath(contact.id))} />
          <AlertDialog open={!!deactivating} onOpenChange={(open) => { if (!open) setDeactivating(null) }}>
            <AlertDialogBackdrop />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {deactivating?.length === 1
                    ? fill(t("Deactivate {name}?"), { name: deactivating[0].name })
                    : fill(t("Deactivate {count} contacts?"), { count: count(deactivating?.length ?? 0, readerLanguage) })}
                </AlertDialogTitle>
                <AlertDialogDescription>{t("These contacts will appear as inactive. You can activate them again from the contacts table.")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
                <Button variant="destructive" data-agent-confirm={`Deactivates ${deactivating?.map((row) => row.name).join(", ") ?? ""}`}
                  onClick={() => { if (deactivating) statusChange(deactivating.map((row) => row.id), "inactive") }}>
                  {t("Deactivate")}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  )
}

export const crmContactsRoutes: RouteDef[] = [
  { pattern: path, title: "Contacts", permission: "crm:read", render: () => <ContactsPage /> },
  {
    pattern: `${path}/:id`, title: "Contact", permission: "crm:read",
    crumbs: () => [{ label: "Contacts", to: path }, { label: "Contact" }],
    render: ({ params }) => <ContactDetailPage key={params.id} id={params.id} />,
  },
]
