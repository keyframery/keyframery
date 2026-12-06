"use client"

import { ArrowUpRight, Check, UserRoundPlus } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable } from "./table"
import {
  DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue,
} from "@/components/ui/description-list"
import {
  Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MenuItem, MenuSeparator } from "@/components/ui/menu"

import { closeDateError, CrmDeleteDialog } from "./crm-fields"
import { LeadSheet, leadSources, leadStatuses } from "./crm-lead-sheet"
import { counted, fill } from "./crm-strings"
import { useTableQuery } from "./crm-table-query"
import { addDays, amountMessages, closeDateAt, parseUsd, today } from "./crm-values"
import type { Lead } from "./data"
import { FrontdeskDatePicker } from "./date-picker"
import { ErrorPage } from "./errors"
import { date } from "./format"
import { translate, useLanguage, useT } from "./i18n"
import { icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, toaster, useStore, type State } from "./store"

const leadPath = "/crm/leads"
const leadUrl = (id: string) => `${leadPath}/${encodeURIComponent(id)}`
const filterKeys = ["status", "source"] as const
const qualifiable = new Set<Lead["status"]>(["new", "contacted", "unqualified"])

function LeadStatus({ status }: { status: Lead["status"] }) {
  const t = useT()
  const variant = status === "converted" || status === "qualified" ? "success" : status === "unqualified" ? "outline" : "secondary"
  return <Badge variant={variant}>{t(leadStatuses[status])}</Badge>
}

type LeadRow = Lead & { owner?: State["team"][number] }

/** Qualifies a lead through its one store action, with the store's reason when it refuses. */
function useQualify() {
  const { actions } = useStore()
  const t = useT()
  return (id: string) => {
    try {
      actions.qualifyLead(id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The lead could not be qualified."))
    }
  }
}

function LeadsPage() {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const qualify = useQualify()
  const canEdit = can(state, "crm:write")
  const [adding, setAdding] = React.useState(false)
  const [converting, setConverting] = React.useState<Lead | null>(null)
  const [convertOpen, setConvertOpen] = React.useState(false)
  const [deleting, setDeleting] = React.useState<Lead | null>(null)
  const rows = React.useMemo(
    () => state.leads.map((lead): LeadRow => ({ ...lead, owner: state.team.find((person) => person.id === lead.ownerId) })),
    [state.leads, state.team],
  )
  const columns = React.useMemo<DataTableColumnDef<LeadRow>[]>(() => [
    {
      id: "name",
      header: t("Lead"),
      accessor: (row) => `${row.name} ${row.email} ${row.company}`,
      sortValue: (row) => row.name,
      searchable: true,
      hideable: false,
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <PersonAvatar person={row} size="md" />
          <span className="flex min-w-0 flex-col items-start">
            <InlineLink to={leadUrl(row.id)} className="whitespace-normal text-start">{row.name}</InlineLink>
            <span className="text-[12px] text-muted-foreground">{row.company}</span>
          </span>
        </span>
      ),
    },
    {
      id: "status",
      header: t("Status"),
      filter: { options: Object.entries(leadStatuses).map(([value, label]) => ({ value, label: t(label) })) },
      cell: (row) => <LeadStatus status={row.status} />,
    },
    {
      id: "source",
      header: t("Source"),
      hideBelow: "md",
      filter: { options: Object.entries(leadSources).map(([value, label]) => ({ value, label: t(label) })) },
      cell: (row) => t(leadSources[row.source]),
    },
    {
      id: "owner", header: t("Owner"), hideBelow: "lg", accessor: (row) => row.owner?.name ?? "",
      cell: ({ owner }) => owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : "—",
    },
    { id: "createdAt", header: t("Added"), hideBelow: "sm", cell: (row) => <time dateTime={row.createdAt}>{date(row.createdAt, readerLanguage)}</time> },
  ], [readerLanguage, t])
  const tableQuery = useTableQuery(columns, { filterKeys, defaultSort: { id: "createdAt", direction: "descending" } })

  const remove = (lead: Lead) => {
    try {
      actions.deleteLead(lead.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The lead could not be deleted."))
    }
  }

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Leads")}
        description={counted(t, rows.length, "{count} lead in your workspace", "{count} leads in your workspace")}
        actions={canEdit && <Button variant="primary" onClick={() => setAdding(true)}><UserRoundPlus {...icon} />{t("Add lead")}</Button>}
      />
      <DataTable
        label={t("Leads")}
        className="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
        data={rows}
        columns={columns}
        selectable={false}
        {...tableQuery.table}
        searchPlaceholder={t("Search leads")}
        emptyTitle={t("No leads found")}
        emptyDescription={t("Try a different search or clear your filters.")}
        rowActions={(row) => (
          <>
            <MenuItem value="open" render={<a {...linkProps(router, leadUrl(row.id))} />}>{t("Open lead")}</MenuItem>
            {canEdit && (
              <>
                {qualifiable.has(row.status) && <MenuItem value="qualify" onClick={() => qualify(row.id)}>{t("Qualify")}</MenuItem>}
                {row.status === "qualified" && <MenuItem value="convert" onClick={() => { setConverting(row); setConvertOpen(true) }}>{t("Convert")}</MenuItem>}
                <MenuSeparator />
                <MenuItem value="delete" destructive onClick={() => setDeleting(row)}>{t("Delete")}</MenuItem>
              </>
            )}
          </>
        )}
      />
      {canEdit && (
        <>
          <LeadSheet open={adding} onClose={() => setAdding(false)} />
          {converting && <ConvertLeadDialog lead={converting} open={convertOpen} onOpenChange={setConvertOpen} />}
          <CrmDeleteDialog
            name={deleting?.name ?? null}
            description={deleting?.status === "converted"
              ? t("The contact and deal made from this lead stay in the CRM.")
              : t("The inquiry and its notes are removed from the leads list.")}
            onConfirm={() => { if (deleting) remove(deleting) }}
            onClose={() => setDeleting(null)}
          />
        </>
      )}
    </div>
  )
}

function LeadPage({ id }: { id: string }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = useT()
  const qualify = useQualify()
  const [converting, setConverting] = React.useState(false)
  const lead = state.leads.find((row) => row.id === id)
  if (!lead) return <ErrorPage code="404" />

  const owner = state.team.find((person) => person.id === lead.ownerId)
  const company = state.companies.find((row) => row.id === lead.companyId)
  const contact = state.contacts.find((row) => row.id === lead.contactId)
  const deal = state.deals.find((row) => row.id === lead.dealId)
  const writable = can(state, "crm:write")
  const details = [
    [t("Email"), <bdi>{lead.email}</bdi>],
    [t("Company"), company ? <InlineLink to={`/crm/companies/${encodeURIComponent(company.id)}`} className="whitespace-normal text-start">{company.name}</InlineLink> : lead.company],
    [t("Source"), t(leadSources[lead.source])],
    [t("Owner"), owner ? <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span> : t("Unassigned")],
    [t("Added"), <time dateTime={lead.createdAt}>{date(lead.createdAt, readerLanguage)}</time>],
  ] as const

  return (
    <div className={pageStack}>
      <PageHeader
        title={lead.name}
        back={{ to: leadPath, label: t("Leads") }}
        lead={<PersonAvatar person={lead} size="lg" />}
        badges={<LeadStatus status={lead.status} />}
        description={[lead.title && translate(readerLanguage, lead.title), lead.company].filter(Boolean).join(" · ")}
        actions={writable && lead.status !== "converted" && (
          lead.status === "qualified"
            ? <Button variant="primary" onClick={() => setConverting(true)}><ArrowUpRight {...icon} className="rtl:-scale-x-100" />{t("Convert lead")}</Button>
            : <Button variant="primary" onClick={() => qualify(id)}><Check {...icon} />{t("Qualify lead")}</Button>
        )}
      />
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Card className="gap-3">
            <CardHeader><CardTitle render={<h2 />}>{t("Inquiry details")}</CardTitle></CardHeader>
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
              <CardHeader><CardTitle render={<h2 />}>{t("Conversion records")}</CardTitle></CardHeader>
              <CardContent>
                <DescriptionList layout="rows" className="[--description-list-gap:0.5rem]">
                  <DescriptionListItem>
                    <DescriptionListTerm>{t("Contact")}</DescriptionListTerm>
                    <DescriptionListDetails>
                      <DescriptionListValue>{contact ? <InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`}>{contact.name}</InlineLink> : t("Contact unavailable")}</DescriptionListValue>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>{t("Deal")}</DescriptionListTerm>
                    <DescriptionListDetails>
                      <DescriptionListValue>{deal ? <InlineLink to={`/crm/deals/${encodeURIComponent(deal.id)}`} className="whitespace-normal text-start">{deal.name}</InlineLink> : t("Deal unavailable")}</DescriptionListValue>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                </DescriptionList>
              </CardContent>
            </Card>
          )}
        </div>
        <Card className="gap-3">
          <CardHeader><CardTitle render={<h2 />}>{t("Lead notes")}</CardTitle></CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">{lead.notes || t("No notes have been recorded for this lead.")}</p>
          </CardContent>
        </Card>
      </div>
      {writable && <ConvertLeadDialog lead={lead} open={converting} onOpenChange={setConverting} />}
    </div>
  )
}

/** Converts a qualified lead into a contact and a deal: the lead page and the leads table both open it. */
function ConvertLeadDialog({ lead, open, onOpenChange }: { lead: Lead; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { actions } = useStore()
  const t = useT()
  const initialName = fill(t("{company} · Clinic rollout"), { company: lead.company })
  const [name, setName] = React.useState(initialName)
  const [amount, setAmount] = React.useState("")
  const [closeDate, setCloseDate] = React.useState<string | null>(() => addDays(today(), 30))
  const [attempted, setAttempted] = React.useState(false)
  const [dateError, setDateError] = React.useState("")
  const [error, setError] = React.useState("")
  const cleanName = name.trim()
  const amountValue = parseUsd(amount, t.language)

  // Each opening starts from the suggested deal.
  React.useEffect(() => {
    if (!open) return
    setName(initialName)
    setAmount("")
    setCloseDate(addDays(today(), 30))
    setAttempted(false)
    setDateError("")
    setError("")
  }, [open, initialName])

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAttempted(true)
    const dateInput = event.currentTarget.querySelector<HTMLInputElement>("[data-close-date] input")
    const problem = closeDateError(closeDate, dateInput, t.language)
    setDateError(problem ? t(problem) : "")
    if (!cleanName || amountValue.error || !closeDate || problem) return
    try {
      actions.convertLead(lead.id, { dealName: cleanName, value: amountValue.cents, expectedCloseAt: closeDateAt(closeDate) })
      onOpenChange(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : t("The lead could not be converted."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Convert lead")}</DialogTitle>
          <DialogDescription>{fill(t("Convert {name} to a contact and open a deal for {company}."), { name: lead.name, company: lead.company })}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="mt-4">
          <div className="grid gap-4">
            <LabelledField label={t("Deal name")} error={attempted && !cleanName ? t("Enter a deal name.") : undefined}>
              <Input value={name} onChange={(event) => setName(event.currentTarget.value)} required />
            </LabelledField>
            <LabelledField label={t("Deal value (USD)")} error={attempted && amountValue.error ? t(amountMessages[amountValue.error]) : undefined}>
              <Input inputMode="decimal" dir="ltr" className="text-start" value={amount} placeholder={t("0.00")} onChange={(event) => setAmount(event.currentTarget.value)} required />
            </LabelledField>
            <LabelledField label={t("Expected close")} error={dateError || undefined}>
              <div data-close-date className="contents">
                <FrontdeskDatePicker label={t("Expected close")} min={today()} value={closeDate} onChange={(value) => {
                  setCloseDate(value)
                  setDateError("")
                }} />
              </div>
            </LabelledField>
            {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button variant="primary" type="submit" data-agent-confirm={`Converts ${lead.name} to a contact and opens the deal "${cleanName || initialName}".`}>
              {t("Convert lead")}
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
    render: ({ params }) => <LeadPage key={params.id} id={params.id} />,
  },
]
