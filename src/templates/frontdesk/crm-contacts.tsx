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
import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "@/components/ui/data-table"
import { MenuItem } from "@/components/ui/menu"

import { ContactBadge, ContactDetailPage } from "./crm-contact-detail"
import { ContactSheet } from "./crm-contact-sheet"
import type { Contact, Member } from "./data"
import { date, plural } from "./format"
import { useT } from "./i18n"
import { csvCell, downloadText, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, toaster, useStore } from "./store"

const path = "/crm/contacts"
const contactPath = (id: string) => `${path}/${encodeURIComponent(id)}`
const pageSizes = [10, 20, 50] as const
const filterKeys = ["status", "company", "tags"] as const
const statusOptions = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
]

type Row = Contact & { companyName: string; owner?: Member }

function exportContacts(rows: Row[]) {
  if (!rows.length) {
    toaster.info("No contacts match these filters")
    return
  }
  const header = ["Name", "Email", "Phone", "Job title", "Company", "Owner", "Status", "Tags", "Added (UTC)"]
  const values = rows.map((row) => [
    row.name, row.email, row.phone ?? "", row.title, row.companyName, row.owner?.name ?? "",
    row.status, row.tags.join("; "), row.createdAt.slice(0, 10),
  ])
  const cell = (value: string) => {
    // Keep user-entered values as text in spreadsheet apps.
    const text = value.replace(/\r\n?/g, "\n")
    return csvCell(/^\s*[=+@-]/.test(text) ? `'${text}` : text)
  }
  const file = `larkspur-contacts-${rows.length}.csv`
  downloadText(file, [header, ...values].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n")
  toaster.success(`Exported ${plural(rows.length, "contact")}`, { description: file })
}

function ContactsPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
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
        { value: "none", label: "No company" },
      ] },
      cell: (row) => row.companyId && row.companyName
        ? <InlineLink to={`/crm/companies/${encodeURIComponent(row.companyId)}`} className="font-medium">{row.companyName}</InlineLink>
        : <span className="text-muted-foreground">Unlinked</span>,
    },
    {
      id: "title",
      header: "Job title",
      hideBelow: "lg",
      cell: (row) => <span className="text-muted-foreground">{row.title || "—"}</span>,
    },
    {
      id: "owner",
      header: t("Owner"),
      accessor: (row) => row.owner?.name ?? "",
      hideBelow: "md",
      cell: (row) => (
        <span className="flex items-center gap-2">
          {row.owner && <PersonAvatar person={row.owner} />}
          <span>{row.owner?.name ?? "Unassigned"}</span>
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      filter: { options: statusOptions },
      cell: (row) => <ContactBadge status={row.status} />,
    },
    {
      id: "tags",
      header: "Tags",
      hideBelow: "lg",
      filter: { options: [...new Set(rows.flatMap((row) => row.tags))].sort().map((value) => ({ value })) },
      cell: (row) => (
        <span className="flex max-w-48 flex-wrap gap-1 break-words whitespace-normal">
          {row.tags.map((tag) => <Badge key={tag} variant="outline" className="max-w-full"><span className="truncate">{tag}</span></Badge>)}
        </span>
      ),
    },
    {
      id: "added",
      header: "Added",
      accessor: (row) => row.createdAt,
      hideBelow: "lg",
      cell: (row) => <time dateTime={row.createdAt} dir="ltr" className="text-muted-foreground">{date(row.createdAt)}</time>,
    },
  ], [rows, state.companies, t])

  const query = router.query
  const search = query.get("q") ?? ""
  const list = (key: string) => query.get(key)?.split(",").filter(Boolean) ?? []
  const filters = Object.fromEntries(filterKeys.map((key) => [key, list(key)]))
  const sortParam = query.get("sort") ?? "name"
  const sortId = sortParam.replace(/^-/, "")
  let sort: DataTableSort = { id: "name", direction: "ascending" }
  if (sortParam === "none") sort = null
  else if (columns.some((column) => column.id === sortId)) {
    sort = { id: sortId, direction: sortParam.startsWith("-") ? "descending" : "ascending" }
  }
  const hidden = list("columns").filter((id) => columns.some((column) => column.hideable !== false && column.id === id))
  const requestedIds = new Set(list("selected"))
  const selected = rows.filter((row) => requestedIds.has(row.id)).map((row) => row.id)
  const sizeParam = Number(query.get("perPage"))
  const pageSize = pageSizes.find((size) => size === sizeParam) ?? pageSizes[0]
  const pageParam = Number(query.get("page"))
  const page = Number.isSafeInteger(pageParam) && pageParam > 1 ? pageParam : 1

  const statusChange = (ids: string[], status: Contact["status"]) => {
    try {
      actions.setContactsStatus(ids, status)
      setDeactivating(null)
      router.setQuery({ selected: null })
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : "The contacts could not be updated.")
    }
  }
  const openSheet = (contact?: Contact) => {
    setEditing(contact)
    setSheetOpen(true)
  }
  const companyCount = new Set(rows.map((row) => row.companyId).filter(Boolean)).size
  const description = companyCount ? `${plural(rows.length, "contact")} across ${plural(companyCount, "company", "companies")}` : plural(rows.length, "contact")

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Contacts")}
        description={<bdi>{description}</bdi>}
        actions={
          <>
            {canExport && (
              <Button onClick={() => exportContacts(sortRows(filterRows(searchRows(rows, columns, search), columns, filters), columns, sort))}>
                <Download {...icon} />Export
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
        searchPlaceholder="Search contacts"
        search={search}
        onSearchChange={(next) => router.setQuery({ q: next, page: null })}
        filters={filters}
        onFiltersChange={(next) => router.setQuery({
          ...Object.fromEntries(filterKeys.map((key) => [key, next[key]?.join(",") ?? null])),
          page: null,
        })}
        sort={sort}
        onSortChange={(next) => {
          const value = next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : "none"
          router.setQuery({ sort: value === "name" ? null : value, page: null })
        }}
        hiddenColumns={hidden}
        onHiddenColumnsChange={(next) => router.setQuery({ columns: next.join(",") })}
        selected={selected}
        onSelectedChange={(next) => router.setQuery({ selected: next.join(",") })}
        page={page}
        onPageChange={(next, details) => {
          // The related filter or page size callback has already reset the page.
          if (details.reason === "filter-change" || details.reason === "page-size-change") return
          router.setQuery({ page: next > 1 ? String(next) : null })
        }}
        pageSize={pageSize}
        pageSizes={[...pageSizes]}
        onPageSizeChange={(next) => router.setQuery({ perPage: next !== pageSizes[0] ? String(next) : null, page: null })}
        emptyTitle="No contacts match"
        emptyDescription="Try another name or clear the filters."
        rowActions={(row) => (
          <>
            <MenuItem value="open" render={<a {...linkProps(router, contactPath(row.id))} />}>View contact</MenuItem>
            {canEdit && <MenuItem value="edit" onClick={() => openSheet(row)}>{t("Edit contact")}</MenuItem>}
          </>
        )}
        bulkActions={(ids) => {
          const chosen = rows.filter((row) => ids.includes(row.id))
          const active = chosen.filter((row) => row.status === "active")
          const inactive = chosen.filter((row) => row.status === "inactive")
          return (
            <>
              {canExport && <DataTableBulkAction icon={<Download {...icon} />} label="Export selected" aria-label="Export selected" onClick={() => exportContacts(chosen)} />}
              {canEdit && (
                <>
                  <DataTableBulkAction icon={<UserRoundCheck {...icon} />} label="Activate" aria-label="Activate" disabled={!inactive.length}
                    onClick={() => statusChange(inactive.map((row) => row.id), "active")} />
                  <DataTableBulkAction icon={<UserRoundMinus {...icon} />} label="Deactivate" aria-label="Deactivate" disabled={!active.length}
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
                <AlertDialogTitle>{deactivating?.length === 1 ? `Deactivate ${deactivating[0].name}?` : `Deactivate ${deactivating?.length ?? 0} contacts?`}</AlertDialogTitle>
                <AlertDialogDescription>These contacts will appear as inactive. You can activate them again from the contacts table.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogClose>Cancel</AlertDialogClose>
                <Button variant="destructive" data-agent-confirm={`Deactivates ${deactivating?.map((row) => row.name).join(", ") ?? ""}`}
                  onClick={() => { if (deactivating) statusChange(deactivating.map((row) => row.id), "inactive") }}>
                  Deactivate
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
