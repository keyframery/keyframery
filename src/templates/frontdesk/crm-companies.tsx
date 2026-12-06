"use client"

import { Building2, CalendarPlus, Plus } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable, type DataTableColumnDef } from "@/components/ui/data-table"
import {
  DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue,
} from "@/components/ui/description-list"

import type { Company } from "./data"
import { ErrorPage } from "./errors"
import { date, money, plural } from "./format"
import { useT } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { useLink, useRouter, type RouteDef } from "./router"
import { can, useStore, type State } from "./store"

const companyPath = "/crm/companies"
const statuses: Record<Company["status"], string> = {
  customer: "Customer", prospect: "Prospect", former: "Former",
}

function CompanyStatus({ status }: { status: Company["status"] }) {
  const variant = status === "customer" ? "success" : status === "prospect" ? "secondary" : "outline"
  return <Badge variant={variant}>{statuses[status]}</Badge>
}

function CompanyIcon({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? "grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted text-muted-foreground" : "grid size-8 shrink-0 place-items-center rounded-[8px] bg-muted text-muted-foreground"}>
      <Building2 {...icon} />
    </span>
  )
}

type CompanyRow = Company & { owner?: State["team"][number]; openDeals: number }

const columns: DataTableColumnDef<CompanyRow>[] = [
  {
    id: "name",
    header: "Company",
    accessor: (row) => `${row.name} ${row.domain}`,
    sortValue: (row) => row.name,
    searchable: true,
    hideable: false,
    cell: (row) => (
      <span className="flex min-w-0 items-center gap-2.5">
        <CompanyIcon />
        <span className="flex min-w-0 flex-col items-start">
          <InlineLink to={`${companyPath}/${row.id}`} className="whitespace-normal text-start">{row.name}</InlineLink>
          <span className="text-[12px] text-muted-foreground" dir="ltr">{row.domain}</span>
        </span>
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    filter: { options: Object.entries(statuses).map(([value, label]) => ({ value, label })) },
    cell: (row) => <CompanyStatus status={row.status} />,
  },
  { id: "industry", header: "Specialty", searchable: true, hideBelow: "md" },
  {
    id: "location", header: "Location", hideBelow: "lg", searchable: true,
    accessor: ({ address }) => [address.city, address.region].filter(Boolean).join(", "),
  },
  {
    id: "owner", header: "Owner", hideBelow: "md", accessor: (row) => row.owner?.name ?? "",
    cell: ({ owner }) => owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : "—",
  },
  { id: "openDeals", header: "Open deals", align: "end", hideBelow: "sm", className: "tabular-nums" },
]

function CompaniesPage() {
  const { state } = useStore()
  const t = useT()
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

  return (
    <div className={pageStack}>
      <PageHeader title={t("Companies")} description={`${plural(rows.length, "company", "companies")} in your workspace`} />
      <DataTable
        label={t("Companies")}
        className="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
        data={rows}
        columns={columns}
        selectable={false}
        defaultSort={{ id: "name", direction: "ascending" }}
        defaultPageSize={10}
        searchPlaceholder="Search companies"
        emptyTitle="No companies found"
        emptyDescription="Try a different name or clear your filters."
      />
    </div>
  )
}

function CompanyPage({ id }: { id: string }) {
  const { state } = useStore()
  const t = useT()
  const router = useRouter()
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
    ["Owner", owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : "Unassigned"],
    ["Team size", company.size > 0 ? plural(company.size, "person", "people") : "Not recorded"],
    ["Location", address.length ? address.map((line) => <span key={line} className="block">{line}</span>) : "Not recorded"],
    ["Added", date(company.createdAt)],
  ] as const

  return (
    <div className={pageStack}>
      <PageHeader
        title={company.name}
        back={{ to: companyPath, label: t("Companies") }}
        lead={<CompanyIcon large />}
        badges={<CompanyStatus status={company.status} />}
        description={<>{company.industry} <span aria-hidden>·</span> <bdi>{company.domain}</bdi></>}
        actions={
          <>
            {can(state, "crm:write") && router.canOpen(logActivity) && (
              <Button render={<a {...activityLink} />}><CalendarPlus {...icon} />Log activity</Button>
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
                        <InlineLink to={`/crm/contacts/${contact.id}`}>{contact.name}</InlineLink>
                        <span className="text-[12px] text-muted-foreground">{contact.title}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : <p className="py-2 text-muted-foreground">No contacts are linked to this company.</p>}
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
                          <InlineLink to={`/crm/deals/${deal.id}`} className="whitespace-normal text-start">{deal.name}</InlineLink>
                          {stage && <Badge variant={stage.kind === "won" ? "success" : "secondary"}>{stage.name}</Badge>}
                        </div>
                        <span className="shrink-0 pt-0.5 font-medium tabular-nums"><bdi>{money(deal.value)}</bdi></span>
                      </li>
                    )
                  })}
                </ul>
              ) : <p className="py-2 text-muted-foreground">No deals are linked to this company.</p>}
            </CardContent>
          </Card>

          <Card className="gap-2">
            <CardHeader>
              <CardTitle render={<h2 />}>Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              {activities.length ? (
                <ul className="divide-y divide-border">
                  {activities.map((activity) => (
                    <li key={activity.id} className="flex items-start justify-between gap-3 py-2.5">
                      <div className="flex min-w-0 flex-col items-start">
                        <InlineLink to={`/crm/activities/${activity.id}`} className="whitespace-normal text-start">{activity.title}</InlineLink>
                        <span className="text-[12px] text-muted-foreground capitalize">{activity.type}</span>
                      </div>
                      <time dateTime={activity.createdAt} className="shrink-0 pt-0.5 text-[12px] text-muted-foreground">{date(activity.createdAt)}</time>
                    </li>
                  ))}
                </ul>
              ) : <p className="py-2 text-muted-foreground">No activity has been logged for this company.</p>}
            </CardContent>
          </Card>
        </div>
        <Card className="gap-3">
          <CardHeader>
            <CardTitle render={<h2 />}>About the company</CardTitle>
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
    </div>
  )
}

export const crmCompaniesRoutes: RouteDef[] = [
  { pattern: companyPath, title: "Companies", permission: "crm:read", render: () => <CompaniesPage /> },
  {
    pattern: `${companyPath}/:id`, title: "Company", permission: "crm:read",
    crumbs: () => [{ label: "Companies", to: companyPath }, { label: "Company" }],
    render: ({ params }) => <CompanyPage id={params.id} />,
  },
]
