"use client"

import { ArrowUpRight, Check } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable, type DataTableColumnDef } from "@/components/ui/data-table"
import {
  DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue,
} from "@/components/ui/description-list"
import {
  Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import { CrmDatePicker } from "./crm-fields"
import { onDay, type Lead } from "./data"
import { ErrorPage } from "./errors"
import { date, plural } from "./format"
import { useT } from "./i18n"
import { icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import type { RouteDef } from "./router"
import { can, toaster, useStore, type State } from "./store"

const leadPath = "/crm/leads"
const statuses: Record<Lead["status"], string> = {
  new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", unqualified: "Unqualified",
}
const sources: Record<Lead["source"], string> = {
  website: "Website", referral: "Referral", outbound: "Outbound", event: "Event",
}

function LeadStatus({ status }: { status: Lead["status"] }) {
  const variant = status === "converted" || status === "qualified" ? "success" : status === "unqualified" ? "outline" : "secondary"
  return <Badge variant={variant}>{statuses[status]}</Badge>
}

type LeadRow = Lead & { owner?: State["team"][number] }

const columns: DataTableColumnDef<LeadRow>[] = [
  {
    id: "name",
    header: "Lead",
    accessor: (row) => `${row.name} ${row.email} ${row.company}`,
    sortValue: (row) => row.name,
    searchable: true,
    hideable: false,
    cell: (row) => (
      <span className="flex min-w-0 items-center gap-2.5">
        <PersonAvatar person={row} size="md" />
        <span className="flex min-w-0 flex-col items-start">
          <InlineLink to={`${leadPath}/${row.id}`} className="whitespace-normal text-start">{row.name}</InlineLink>
          <span className="text-[12px] text-muted-foreground">{row.company}</span>
        </span>
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    filter: { options: Object.entries(statuses).map(([value, label]) => ({ value, label })) },
    cell: (row) => <LeadStatus status={row.status} />,
  },
  {
    id: "source",
    header: "Source",
    hideBelow: "md",
    filter: { options: Object.entries(sources).map(([value, label]) => ({ value, label })) },
    cell: (row) => sources[row.source],
  },
  {
    id: "owner", header: "Owner", hideBelow: "lg", accessor: (row) => row.owner?.name ?? "",
    cell: ({ owner }) => owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : "—",
  },
  { id: "createdAt", header: "Added", hideBelow: "sm", cell: (row) => <time dateTime={row.createdAt}>{date(row.createdAt)}</time> },
]

function LeadsPage() {
  const { state } = useStore()
  const t = useT()
  const rows = React.useMemo(
    () => state.leads.map((lead): LeadRow => ({ ...lead, owner: state.team.find((person) => person.id === lead.ownerId) })),
    [state.leads, state.team],
  )

  return (
    <div className={pageStack}>
      <PageHeader title={t("Leads")} description={`${plural(rows.length, "lead")} in your workspace`} />
      <DataTable
        label={t("Leads")}
        className="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
        data={rows}
        columns={columns}
        selectable={false}
        defaultSort={{ id: "createdAt", direction: "descending" }}
        defaultPageSize={10}
        searchPlaceholder="Search leads"
        emptyTitle="No leads found"
        emptyDescription="Try a different search or clear your filters."
      />
    </div>
  )
}

function LeadPage({ id }: { id: string }) {
  const { state, actions } = useStore()
  const t = useT()
  const lead = state.leads.find((row) => row.id === id)
  if (!lead) return <ErrorPage code="404" />

  const owner = state.team.find((person) => person.id === lead.ownerId)
  const company = state.companies.find((row) => row.id === lead.companyId)
  const contact = state.contacts.find((row) => row.id === lead.contactId)
  const deal = state.deals.find((row) => row.id === lead.dealId)
  const writable = can(state, "crm:write")
  const details = [
    ["Email", <bdi>{lead.email}</bdi>],
    [t("Company"), company ? <InlineLink to={`/crm/companies/${company.id}`} className="whitespace-normal text-start">{company.name}</InlineLink> : lead.company],
    ["Source", sources[lead.source]],
    ["Owner", owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : "Unassigned"],
    ["Added", <time dateTime={lead.createdAt}>{date(lead.createdAt)}</time>],
  ] as const

  const qualify = () => {
    try {
      actions.qualifyLead(id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : "The lead could not be qualified.")
    }
  }

  return (
    <div className={pageStack}>
      <PageHeader
        title={lead.name}
        back={{ to: leadPath, label: t("Leads") }}
        lead={<PersonAvatar person={lead} size="lg" />}
        badges={<LeadStatus status={lead.status} />}
        description={[lead.title, lead.company].filter(Boolean).join(" · ")}
        actions={writable && lead.status !== "converted" && (
          lead.status === "qualified"
            ? <ConvertLeadDialog key={lead.id} lead={lead} />
            : <Button variant="primary" onClick={qualify}><Check {...icon} />Qualify lead</Button>
        )}
      />
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Card className="gap-3">
            <CardHeader><CardTitle render={<h2 />}>Inquiry details</CardTitle></CardHeader>
            <CardContent>
              <DescriptionList layout="grid" columns={2} className="[--description-list-gap:0.5rem]">
                {details.map(([term, value]) => (
                  <DescriptionListItem key={term}>
                    <DescriptionListTerm>{term}</DescriptionListTerm>
                    <DescriptionListDetails><DescriptionListValue>{value}</DescriptionListValue></DescriptionListDetails>
                  </DescriptionListItem>
                ))}
              </DescriptionList>
            </CardContent>
          </Card>
          {lead.status === "converted" && (
            <Card className="gap-3">
              <CardHeader><CardTitle render={<h2 />}>Conversion records</CardTitle></CardHeader>
              <CardContent>
                <DescriptionList layout="rows" className="[--description-list-gap:0.5rem]">
                  <DescriptionListItem>
                    <DescriptionListTerm>{t("Contact")}</DescriptionListTerm>
                    <DescriptionListDetails>
                      <DescriptionListValue>{contact ? <InlineLink to={`/crm/contacts/${contact.id}`}>{contact.name}</InlineLink> : "Contact unavailable"}</DescriptionListValue>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>{t("Deal")}</DescriptionListTerm>
                    <DescriptionListDetails>
                      <DescriptionListValue>{deal ? <InlineLink to={`/crm/deals/${deal.id}`} className="whitespace-normal text-start">{deal.name}</InlineLink> : "Deal unavailable"}</DescriptionListValue>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                </DescriptionList>
              </CardContent>
            </Card>
          )}
        </div>
        <Card className="gap-3">
          <CardHeader><CardTitle render={<h2 />}>Lead notes</CardTitle></CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">{lead.notes || "No notes have been recorded for this lead."}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

const valueError = "Enter a positive amount with up to two decimal places."

function ConvertLeadDialog({ lead }: { lead: Lead }) {
  const { actions } = useStore()
  const initialName = `${lead.company} · Clinic rollout`
  const [open, setOpen] = React.useState(false)
  const [name, setName] = React.useState(initialName)
  const [amount, setAmount] = React.useState("")
  const [closeDate, setCloseDate] = React.useState<string | null>(onDay(30).slice(0, 10))
  const [attempted, setAttempted] = React.useState(false)
  const [dateError, setDateError] = React.useState("")
  const [error, setError] = React.useState("")
  const cleanName = name.trim()
  const cents = Math.round(Number(amount.trim()) * 100)
  const validAmount = /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount.trim()) && Number.isSafeInteger(cents) && cents > 0

  const changeOpen = (next: boolean) => {
    if (next) {
      setName(initialName)
      setAmount("")
      setCloseDate(onDay(30).slice(0, 10))
      setAttempted(false)
      setDateError("")
      setError("")
    }
    setOpen(next)
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAttempted(true)
    const dateInput = event.currentTarget.querySelector<HTMLInputElement>('[aria-label="Expected close"]')
    const invalidDate = dateInput?.checkValidity() === false
    setDateError(invalidDate ? "Enter a valid expected close date." : "")
    if (!cleanName || !validAmount || !closeDate || invalidDate) return
    try {
      actions.convertLead(lead.id, { dealName: cleanName, value: cents, expectedCloseAt: `${closeDate}T09:00:00.000Z` })
      setOpen(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : "The lead could not be converted.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button variant="primary" />}><ArrowUpRight {...icon} className="rtl:-scale-x-100" />Convert lead</DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convert lead</DialogTitle>
          <DialogDescription>Convert {lead.name} to a contact and open a deal for {lead.company}.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="mt-4">
          <div className="grid gap-4">
            <LabelledField label="Deal name" error={attempted && !cleanName ? "Enter a deal name." : undefined}>
              <Input value={name} onChange={(event) => setName(event.currentTarget.value)} required />
            </LabelledField>
            <LabelledField label="Deal value (USD)" error={attempted && !validAmount ? valueError : undefined}>
              <Input inputMode="decimal" value={amount} placeholder="0.00" onChange={(event) => setAmount(event.currentTarget.value)} required />
            </LabelledField>
            <LabelledField label="Expected close" error={dateError || (attempted && !closeDate ? "Choose an expected close date." : undefined)}>
              <CrmDatePicker label="Expected close" value={closeDate} onChange={(value) => {
                setCloseDate(value)
                setDateError("")
              }} />
            </LabelledField>
            {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <DialogClose>Cancel</DialogClose>
            <Button variant="primary" type="submit" data-agent-confirm={`Converts ${lead.name} to a contact and opens the deal "${cleanName || initialName}".`}>
              Convert lead
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export const crmLeadsRoutes: RouteDef[] = [
  { pattern: leadPath, title: "Leads", permission: "crm:read", render: () => <LeadsPage /> },
  {
    pattern: `${leadPath}/:id`, title: "Lead", permission: "crm:read",
    crumbs: () => [{ label: "Leads", to: leadPath }, { label: "Lead" }],
    render: ({ params }) => <LeadPage id={params.id} />,
  },
]
