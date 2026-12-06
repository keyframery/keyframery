"use client"

import { Building2, CalendarPlus, Pencil, Plus } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable } from "./table"
import {
  DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue,
} from "@/components/ui/description-list"
import { MenuItem, MenuSeparator } from "@/components/ui/menu"

import { CompanySheet, companyStatuses } from "./crm-company-sheet"
import { CrmDeleteDialog } from "./crm-fields"
import { counted } from "./crm-strings"
import { useTableQuery } from "./crm-table-query"
import type { Activity, Company } from "./data"
import { ErrorPage } from "./errors"
import { count, date, money } from "./format"
import { translate, useLanguage, useT, type Message } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useLink, useRouter, type RouteDef } from "./router"
import { can, toaster, useStore, type State } from "./store"

const companyPath = "/crm/companies"
const companyUrl = (id: string) => `${companyPath}/${encodeURIComponent(id)}`
const filterKeys = ["status", "industry"] as const
const activityLabels = { call: "Call", meeting: "Meeting", note: "Note" } as const satisfies Record<Activity["type"], Message>

function CompanyStatus({ status }: { status: Company["status"] }) {
  const t = useT()
  const variant = status === "customer" ? "success" : status === "prospect" ? "secondary" : "outline"
  return <Badge variant={variant}>{t(companyStatuses[status])}</Badge>
}

function CompanyIcon({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? "grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted text-muted-foreground" : "grid size-8 shrink-0 place-items-center rounded-[8px] bg-muted text-muted-foreground"}>
      <Building2 {...icon} />
    </span>
  )
}

type CompanyRow = Company & { owner?: State["team"][number]; openDeals: number }

function CompaniesPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const canEdit = can(state, "crm:write")
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Company>()
  const [deleting, setDeleting] = React.useState<Company | null>(null)
  const rows = React.useMemo(() => {
    const openStages = new Set(state.dealStages.filter((stage) => stage.kind === "open").map((stage) => stage.id))
    const dealsByCompany = new Map<string, number>()
    for (const deal of state.deals) {
      if (openStages.has(deal.stageId)) dealsByCompany.set(deal.companyId, (dealsByCompany.get(deal.companyId) ?? 0) + 1)
    }
    return state.companies.map((company): CompanyRow => ({
      ...company,
      owner: state.team.find((person) => person.id === company.ownerId),
      openDeals: dealsByCompany.get(company.id) ?? 0,
    }))
  }, [state.companies, state.dealStages, state.deals, state.team])
  const columns = React.useMemo<DataTableColumnDef<CompanyRow>[]>(() => [
    {
      id: "name",
      header: t("Company"),
      accessor: (row) => `${row.name} ${row.domain}`,
      sortValue: (row) => row.name,
      searchable: true,
      hideable: false,
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <CompanyIcon />
          <span className="flex min-w-0 flex-col items-start">
            <InlineLink to={companyUrl(row.id)} className="whitespace-normal text-start">{row.name}</InlineLink>
            <span className="text-[12px] text-muted-foreground" dir="ltr">{row.domain}</span>
          </span>
        </span>
      ),
    },
    {
      id: "status",
      header: t("Status"),
      filter: { options: Object.entries(companyStatuses).map(([value, label]) => ({ value, label: t(label) })) },
      cell: (row) => <CompanyStatus status={row.status} />,
    },
    {
      id: "industry", header: t("Specialty"), searchable: true, hideBelow: "md",
      filter: { options: [...new Set(rows.map((row) => row.industry))].sort().map((value) => ({ value, label: translate(t.language, value) })) },
      /* The stored specialty filters; search also matches the name the reader sees. */
      accessor: (row) => [row.industry, translate(t.language, row.industry)],
      sortValue: (row) => translate(t.language, row.industry),
      cell: (row) => translate(t.language, row.industry),
    },
    {
      id: "location", header: t("Location"), hideBelow: "lg", searchable: true,
      accessor: ({ address }) => [address.city, address.region].filter(Boolean).join(", "),
    },
    {
      id: "owner", header: t("Owner"), hideBelow: "md", accessor: (row) => row.owner?.name ?? "",
      cell: ({ owner }) => owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : "—",
    },
    { id: "openDeals", header: t("Open deals"), align: "end", hideBelow: "sm", className: "tabular-nums", cell: (row) => <bdi>{count(row.openDeals, t.language)}</bdi> },
  ], [rows, t])
  const tableQuery = useTableQuery(columns, { filterKeys, defaultSort: { id: "name", direction: "ascending" } })

  const openSheet = (company?: Company) => {
    setEditing(company)
    setSheetOpen(true)
  }
  const remove = (company: Company) => {
    try {
      actions.deleteCompany(company.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The company could not be deleted."))
    }
  }

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Companies")}
        description={counted(t, rows.length, "{count} company in your workspace", "{count} companies in your workspace")}
        actions={canEdit && <Button variant="primary" onClick={() => openSheet()}><Plus {...icon} />{t("Add company")}</Button>}
      />
      <DataTable
        label={t("Companies")}
        className="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
        data={rows}
        columns={columns}
        selectable={false}
        {...tableQuery.table}
        searchPlaceholder={t("Search companies")}
        emptyTitle={t("No companies found")}
        emptyDescription={t("Try a different name or clear your filters.")}
        rowActions={(row) => (
          <>
            <MenuItem value="open" render={<a {...linkProps(router, companyUrl(row.id))} />}>{t("Open company")}</MenuItem>
            {canEdit && (
              <>
                <MenuItem value="edit" onClick={() => openSheet(row)}>{t("Edit company")}</MenuItem>
                <MenuSeparator />
                <MenuItem value="delete" destructive onClick={() => setDeleting(row)}>{t("Delete")}</MenuItem>
              </>
            )}
          </>
        )}
      />
      {canEdit && (
        <>
          <CompanySheet company={editing} open={sheetOpen} onClose={() => setSheetOpen(false)}
            onCreate={(company) => router.navigate(companyUrl(company.id))} />
          <CrmDeleteDialog
            name={deleting?.name ?? null}
            description={t("Its contacts and leads stay in the CRM without a company. A company with deals, invoices, subscriptions or tickets can't be deleted.")}
            onConfirm={() => { if (deleting) remove(deleting) }}
            onClose={() => setDeleting(null)}
          />
        </>
      )}
    </div>
  )
}

function CompanyPage({ id }: { id: string }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = useT()
  const router = useRouter()
  const [editing, setEditing] = React.useState(false)
  const createDeal = `/wizards/deal?company=${encodeURIComponent(id)}`
  const logActivity = `/crm/activities?company=${encodeURIComponent(id)}&log=1`
  const dealLink = useLink(createDeal)
  const activityLink = useLink(logActivity)
  const company = state.companies.find((row) => row.id === id)
  if (!company) return <ErrorPage code="404" />

  const owner = state.team.find((person) => person.id === company.ownerId)
  const contacts = state.contacts.filter((row) => row.companyId === id)
  const deals = state.deals.filter((row) => row.companyId === id)
  const stages = new Map(state.dealStages.map((stage) => [stage.id, stage]))
  const activities = state.activities
    .filter((row) => row.companyId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)
  const address = [
    company.address.line1,
    [company.address.city, [company.address.region, company.address.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    company.address.country,
  ].filter(Boolean)
  const details = [
    [t("Owner"), owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : t("Unassigned")],
    [t("Team size"), company.size > 0 ? counted(t, company.size, "{count} person", "{count} people") : t("Not recorded")],
    [t("Location"), address.length ? address.map((line) => <span key={line} className="block">{line}</span>) : t("Not recorded")],
    [t("Added"), date(company.createdAt, readerLanguage)],
  ] as const

  return (
    <div className={pageStack}>
      <PageHeader
        title={company.name}
        back={{ to: companyPath, label: t("Companies") }}
        lead={<CompanyIcon large />}
        badges={<CompanyStatus status={company.status} />}
        description={<>{translate(readerLanguage, company.industry)} <span aria-hidden>·</span> <bdi>{company.domain}</bdi></>}
        actions={
          <>
            {can(state, "crm:write") && <Button onClick={() => setEditing(true)}><Pencil {...icon} />{t("Edit company")}</Button>}
            {can(state, "crm:write") && router.canOpen(logActivity) && (
              <Button render={<a {...activityLink} />}><CalendarPlus {...icon} />{t("Log activity")}</Button>
            )}
            {router.canOpen(createDeal) && (
              <Button variant="primary" render={<a {...dealLink} />}><Plus {...icon} />{t("Create deal")}</Button>
            )}
          </>
        }
      />
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Card className="gap-2">
            <CardHeader>
              <CardTitle render={<h2 />}>{t("Contacts")}</CardTitle>
            </CardHeader>
            <CardContent>
              {contacts.length ? (
                <ul className="divide-y divide-border">
                  {contacts.map((contact) => (
                    <li key={contact.id} className="flex min-w-0 items-center gap-2.5 py-2.5">
                      <PersonAvatar person={contact} size="md" />
                      <span className="flex min-w-0 flex-col items-start">
                        <InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`}>{contact.name}</InlineLink>
                        <span className="text-[12px] text-muted-foreground">{translate(readerLanguage, contact.title)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : <p className="py-2 text-muted-foreground">{t("No contacts are linked to this company.")}</p>}
            </CardContent>
          </Card>

          <Card className="gap-2">
            <CardHeader>
              <CardTitle render={<h2 />}>{t("Deals")}</CardTitle>
            </CardHeader>
            <CardContent>
              {deals.length ? (
                <ul className="divide-y divide-border">
                  {deals.map((deal) => {
                    const stage = stages.get(deal.stageId)
                    return (
                      <li key={deal.id} className="flex items-start justify-between gap-3 py-2.5">
                        <div className="flex min-w-0 flex-col items-start gap-1">
                          <InlineLink to={`/crm/deals/${encodeURIComponent(deal.id)}`} className="whitespace-normal text-start">{deal.name}</InlineLink>
                          {stage && <Badge variant={stage.kind === "won" ? "success" : "secondary"}>{translate(readerLanguage, stage.name)}</Badge>}
                        </div>
                        <span className="shrink-0 pt-0.5 font-medium tabular-nums"><bdi>{money(deal.value, readerLanguage)}</bdi></span>
                      </li>
                    )
                  })}
                </ul>
              ) : <p className="py-2 text-muted-foreground">{t("No deals are linked to this company.")}</p>}
            </CardContent>
          </Card>

          <Card className="gap-2">
            <CardHeader>
              <CardTitle render={<h2 />}>{t("Recent activity")}</CardTitle>
            </CardHeader>
            <CardContent>
              {activities.length ? (
                <ul className="divide-y divide-border">
                  {activities.map((activity) => (
                    <li key={activity.id} className="flex items-start justify-between gap-3 py-2.5">
                      <div className="flex min-w-0 flex-col items-start">
                        <InlineLink to={`/crm/activities/${encodeURIComponent(activity.id)}`} className="whitespace-normal text-start">{activity.title}</InlineLink>
                        <span className="text-[12px] text-muted-foreground">{t(activityLabels[activity.type])}</span>
                      </div>
                      <time dateTime={activity.createdAt} className="shrink-0 pt-0.5 text-[12px] text-muted-foreground">{date(activity.createdAt, readerLanguage)}</time>
                    </li>
                  ))}
                </ul>
              ) : <p className="py-2 text-muted-foreground">{t("No activity has been logged for this company.")}</p>}
            </CardContent>
          </Card>
        </div>
        <Card className="gap-3">
          <CardHeader>
            <CardTitle render={<h2 />}>{t("About the company")}</CardTitle>
          </CardHeader>
          <CardContent>
            {company.description && <p className="mb-3 leading-relaxed text-muted-foreground">{company.description}</p>}
            <DescriptionList layout="stacked" className="[--description-list-gap:0.5rem]">
              {details.map(([term, value]) => (
                <DescriptionListItem key={term}>
                  <DescriptionListTerm>{term}</DescriptionListTerm>
                  <DescriptionListDetails><DescriptionListValue>{value}</DescriptionListValue></DescriptionListDetails>
                </DescriptionListItem>
              ))}
            </DescriptionList>
          </CardContent>
        </Card>
      </div>
      {can(state, "crm:write") && <CompanySheet company={company} open={editing} onClose={() => setEditing(false)} />}
    </div>
  )
}

export const crmCompaniesRoutes: RouteDef[] = [
  { pattern: companyPath, title: "Companies", permission: "crm:read", render: () => <CompaniesPage /> },
  {
    pattern: `${companyPath}/:id`, title: "Company", permission: "crm:read",
    crumbs: () => [{ label: "Companies", to: companyPath }, { label: "Company" }],
    render: ({ params }) => <CompanyPage key={params.id} id={params.id} />,
  },
]
