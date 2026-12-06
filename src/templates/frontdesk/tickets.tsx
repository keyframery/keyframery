"use client"

import { ArrowUp, CircleCheck, Clock3, Download, FileImage, GitMerge, RotateCcw, X } from "lucide-react"
import * as React from "react"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "@/components/ui/attachment"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTableBulkAction, type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable, DataTableBulkBar, DataTableContent, DataTableFooter, DataTableToolbar } from "./table"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Textarea } from "@/components/ui/textarea"

import { NOW, type Ticket } from "./data"
import { ErrorPage } from "./errors"
import { count, when } from "./format"
import { Choice, csvCell, downloadText, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { countKey, duration, peopleTextOrSelf, usePeopleT, type PeopleMessage, type PeopleT } from "./people-strings"
import { useRouter, type RouteDef } from "./router"
import { can, toaster, useStore } from "./store"
import { isTicketActive, ticketNow, ticketSla } from "./ticket-metrics"
import { useLanguage } from "./i18n"

const path = "/support/tickets"
const statusLabels = { open: "Open", pending: "Pending", resolved: "Resolved", closed: "Closed" } as const satisfies Record<Ticket["status"], string>
const priorityLabels = { urgent: "Urgent", high: "High", normal: "Normal", low: "Low" } as const satisfies Record<Ticket["priority"], string>
const channelLabels = { email: "Email", chat: "Chat", web: "Web" } as const satisfies Record<Ticket["channel"], string>
const slaLabels = { met: "On time", breached: "Breached", pending: "Counting down", none: "No active SLA" } as const
const options = (labels: Record<string, PeopleMessage>, t: PeopleT) => Object.entries(labels).map(([value, label]) => ({ value, label: t(label) }))
const filterKeys = ["status", "priority", "assignee", "sla", "channel"] as const
const pageSizes = [10, 20, 50]
const activityOrder = (a: Ticket, b: Ticket) => b.updatedAt.localeCompare(a.updatedAt) || b.number - a.number

function useSlaClock() {
  const [now, setNow] = React.useState(NOW)
  React.useEffect(() => {
    const tick = () => setNow(ticketNow())
    tick()
    const handle = window.setInterval(tick, 15_000)
    return () => window.clearInterval(handle)
  }, [])
  return now
}

function TicketStatus({ status }: { status: Ticket["status"] }) {
  const t = usePeopleT()
  return <Badge variant={status === "resolved" ? "success" : status === "open" ? "outline" : "secondary"}>{t(statusLabels[status])}</Badge>
}

function TicketSla({ ticket, now }: { ticket: Ticket; now: number }) {
  const t = usePeopleT()
  const language = useLanguage()
  const sla = ticketSla(ticket, now)
  if (sla === "none") return <span className="text-muted-foreground">—</span>
  if (sla === "met") return <span className="inline-flex items-center gap-1.5 text-muted-foreground"><CircleCheck {...icon} className="size-3.5" />{t("On time")}</span>
  if (sla === "breached") return <span className="inline-flex items-center gap-1.5 text-destructive"><Clock3 {...icon} className="size-3.5" />{t("Breached")}</span>
  const remaining = duration(Math.ceil((Date.parse(ticket.slaDueAt) - now) / 60_000), t, language)
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-amber-700 tabular-nums dark:text-amber-400"><Clock3 {...icon} className="size-3.5" />{t("{time} left", { time: remaining })}</span>
}

function Priority({ value }: { value: Ticket["priority"] }) {
  const t = usePeopleT()
  const dot = {
    urgent: "bg-destructive",
    high: "bg-amber-500",
    normal: "bg-foreground/35",
    low: "bg-foreground/20",
  }[value]
  return <span className="inline-flex items-center gap-1.5"><span aria-hidden className={`size-1.5 rounded-full ${dot}`} />{t(priorityLabels[value])}</span>
}

function TicketsPage() {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = usePeopleT()
  const router = useRouter()
  const { query } = router
  const now = useSlaClock()
  const canExport = can(state, "export:read")
  const rows = React.useMemo(() => [...state.tickets].sort(activityOrder), [state.tickets])
  const assignees = React.useMemo(() => new Map(state.team.map((person) => [person.id, person])), [state.team])
  const requesters = React.useMemo(() => new Map(state.contacts.map((person) => [person.id, person])), [state.contacts])
  const companies = React.useMemo(() => new Map(state.companies.map((company) => [company.id, company.name])), [state.companies])
  const columns = React.useMemo<DataTableColumnDef<Ticket>[]>(() => [
    {
      id: "subject", header: t("Ticket"), hideable: false, searchable: true,
      accessor: (row) => `#${row.number} ${row.subject} ${requesters.get(row.contactId)?.name ?? ""} ${companies.get(row.companyId) ?? ""}`,
      sortValue: (row) => row.number,
      cell: (row) => (
        <div className="flex min-w-0 flex-col items-start gap-0.5 py-1">
          <InlineLink to={`${path}/${row.id}`} className="w-full min-w-0 max-w-80 text-start whitespace-normal" label={t("Ticket {number}: {subject}", { number: row.number, subject: row.subject })}>
            <span className="line-clamp-2 leading-4">{row.subject}</span>
          </InlineLink>
          <span className="max-w-full truncate text-[11.5px] text-muted-foreground">
            <bdi className="tabular-nums">#{row.number}</bdi> · {companies.get(row.companyId) ?? t("Unknown requester")}
          </span>
          <span className="hidden flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-muted-foreground @max-[30rem]/data-table:flex">
            <Priority value={row.priority} />
            {ticketSla(row, now) !== "none" && <TicketSla ticket={row} now={now} />}
          </span>
        </div>
      ),
    },
    { id: "status", header: t("Status"), filter: { title: t("Status"), options: options(statusLabels, t) }, cell: (row) => <TicketStatus status={row.status} /> },
    { id: "priority", header: t("Priority"), hideBelow: "sm", filter: { title: t("Priority"), options: options(priorityLabels, t) }, sortValue: (row) => Object.keys(priorityLabels).indexOf(row.priority), cell: (row) => <Priority value={row.priority} /> },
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
      cell: (row) => {
        const person = assignees.get(row.assigneeId ?? "")
        return person ? <span className="inline-flex items-center gap-2 whitespace-nowrap"><PersonAvatar person={person} />{person.name}</span> : <span className="text-muted-foreground">{t("Unassigned")}</span>
      },
    },
    { id: "sla", header: t("First response SLA"), hideBelow: "sm", accessor: (row) => ticketSla(row, now), filter: { title: t("SLA"), options: options(slaLabels, t) }, cell: (row) => <TicketSla ticket={row} now={now} /> },
    { id: "channel", header: t("Channel"), hideBelow: "lg", filter: { title: t("Channel"), options: options(channelLabels, t) }, cell: (row) => <span className="text-muted-foreground">{t(channelLabels[row.channel])}</span> },
    { id: "updatedAt", header: t("Updated"), hideBelow: "lg", cell: (row) => <bdi><time dateTime={row.updatedAt} className="whitespace-nowrap text-muted-foreground tabular-nums">{when(row.updatedAt, readerLanguage)}</time></bdi> },
  ], [readerLanguage, assignees, companies, now, requesters, rows, t])

  const sortParam = query.get("sort") ?? ""
  const sortId = sortParam.replace(/^-/, "")
  const sort = columns.some((column) => column.id === sortId) ? { id: sortId, direction: sortParam.startsWith("-") ? "descending" as const : "ascending" as const } : null
  const pageSize = Number(query.get("size"))
  const exportTickets = (tickets: Ticket[]) => {
    downloadText("larkspur-support-tickets.csv", [
      ["Ticket", "Subject", "Company", "Status", "Priority", "Assignee", "First response SLA", "Channel", "Updated (UTC)"],
      ...tickets.map((row) => [row.number, row.subject, companies.get(row.companyId) ?? "", statusLabels[row.status], priorityLabels[row.priority],
        assignees.get(row.assigneeId ?? "")?.name ?? "Unassigned", slaLabels[ticketSla(row, now)], channelLabels[row.channel], row.updatedAt]),
    ].map((row) => row.map(csvCell).join(",")).join("\r\n"))
    toaster.success(t(countKey(tickets.length, "Exported 1 ticket", "Exported {count} tickets"), { count: count(tickets.length, readerLanguage) }))
  }

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Tickets")}
        description={`${t(countKey(rows.length, "1 ticket", "{count} tickets"), { count: count(rows.length, readerLanguage) })} · ${t("{count} open or pending", { count: count(rows.filter(isTicketActive).length, readerLanguage) })}`}
        actions={canExport && <Button onClick={() => exportTickets(rows)}><Download {...icon} />{t("Export all")}</Button>}
      />
      <DataTable
        label={t("Tickets")}
        data={rows}
        columns={columns}
        selectable={canExport}
        search={query.get("q") ?? ""}
        onSearchChange={(q) => router.setQuery({ q, page: null })}
        filters={Object.fromEntries(filterKeys.map((key) => [key, query.get(key)?.split(",").filter(Boolean) ?? []]))}
        onFiltersChange={(next) => router.setQuery({
          ...Object.fromEntries(filterKeys.map((key) => [key, next[key]?.join(",") ?? null])),
          page: null,
        })}
        sort={sort}
        onSortChange={(next) => router.setQuery({ sort: next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null })}
        hiddenColumns={(query.get("hide")?.split(",") ?? []).filter((id) => id !== "subject")}
        onHiddenColumnsChange={(next) => router.setQuery({ hide: next.join(",") })}
        page={Math.max(1, Math.trunc(Number(query.get("page"))) || 1)}
        onPageChange={(next, details) => {
          if (details.reason !== "filter-change" && details.reason !== "page-size-change") router.setQuery({ page: next > 1 ? String(next) : null })
        }}
        pageSize={pageSizes.includes(pageSize) ? pageSize : pageSizes[0]}
        onPageSizeChange={(next) => router.setQuery({ size: next === pageSizes[0] ? null : String(next), page: null })}
        pageSizes={pageSizes}
      >
        <DataTableToolbar searchPlaceholder={t("Ticket, subject or customer")} />
        <DataTableContent emptyTitle={t("No tickets match")} emptyDescription={t("Try another search or clear a filter.")} />
        <DataTableBulkBar>{canExport ? (ids) => (
          <DataTableBulkAction icon={<Download {...icon} />} label={t("Export selected")} onClick={() => exportTickets(rows.filter((row) => ids.includes(row.id)))} />
        ) : null}</DataTableBulkBar>
        <DataTableFooter label={t("tickets")} />
      </DataTable>
    </div>
  )
}

function TicketDetailPage({ id }: { id: string }) {
  const { state } = useStore()
  const ticket = state.tickets.find((row) => row.id === id)
  return ticket ? <TicketDetail ticket={ticket} /> : <ErrorPage code="404" />
}

function TicketDetail({ ticket }: { ticket: Ticket }) {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const now = useSlaClock()
  const requester = state.contacts.find((person) => person.id === ticket.contactId)
  const company = state.companies.find((entry) => entry.id === ticket.companyId)
  const assignee = state.team.find((person) => person.id === ticket.assigneeId)
  const mergedInto = state.tickets.find((row) => row.id === ticket.mergedIntoId)
  const canWrite = can(state, "support:write") && !ticket.mergedIntoId
  const open = ticket.status !== "closed"
  const [closing, setClosing] = React.useState(false)
  const [merging, setMerging] = React.useState(false)

  return (
    <div className={pageStack}>
      <PageHeader
        title={ticket.subject}
        back={{ to: path, label: t("Tickets") }}
        description={<><bdi className="tabular-nums">#{ticket.number}</bdi> · {company?.name ?? requester?.name} · {t(channelLabels[ticket.channel])}</>}
        badges={<TicketStatus status={ticket.status} />}
        actions={canWrite && (
          <>
            <Button onClick={() => setMerging(true)}><GitMerge {...icon} />{t("Merge ticket")}</Button>
            {open ? (
              <Button onClick={() => setClosing(true)}><CircleCheck {...icon} />{t("Close ticket")}</Button>
            ) : (
              <Button data-agent-confirm={`Reopens ticket #${ticket.number}`} onClick={() => actions.setTicketStatus(ticket.id, "open")}><RotateCcw {...icon} />{t("Reopen ticket")}</Button>
            )}
          </>
        )}
      />
      {mergedInto && (
        <p className="rounded-xl bg-muted px-4 py-3 text-[13px]">
          {t("This ticket was merged into")} <InlineLink to={`${path}/${mergedInto.id}`}>#{mergedInto.number} · {mergedInto.subject}</InlineLink>
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Card render={<section />} aria-labelledby="ticket-conversation" className="min-w-0 gap-0 pb-0">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle render={<h2 />} id="ticket-conversation">{t("Conversation")}</CardTitle>
          </CardHeader>
          <CardContent className="min-w-0">
            <ol className="divide-y divide-border">
              {ticket.messages.map((message) => {
                const author = state.team.find((person) => person.id === message.authorId) ?? state.contacts.find((person) => person.id === message.authorId)
                return (
                  <li key={message.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4">
                    <PersonAvatar person={author} size="md" />
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-semibold">{author?.name ?? t("Unknown sender")}</span>
                        <bdi><time dateTime={message.at} className="text-[11.5px] text-muted-foreground tabular-nums">{when(message.at, readerLanguage)}</time></bdi>
                        {message.internal && <Badge variant="outline">{t("Internal note")}</Badge>}
                      </div>
                      <p dir="auto" className={`break-words whitespace-pre-wrap leading-relaxed ${message.internal ? "rounded-lg bg-amber-500/10 px-3 py-2" : ""}`}>{message.body}</p>
                      {message.attachments.map((file) => (
                        <Attachment key={file.id} size="sm">
                          <AttachmentMedia><FileImage {...icon} /></AttachmentMedia>
                          <AttachmentContent>
                            <AttachmentTitle>{file.name}</AttachmentTitle>
                            <AttachmentDescription>{t("{size} KB", { size: count(Math.ceil(file.size / 1024), readerLanguage) })}</AttachmentDescription>
                          </AttachmentContent>
                        </Attachment>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ol>
          </CardContent>
          {canWrite && open && <TicketComposer ticket={ticket} />}
        </Card>
        <aside aria-label={t("Ticket context")} className="flex min-w-0 flex-col gap-4">
          <Card className="gap-4">
            <CardHeader><CardTitle render={<h2 />}>{t("Ticket details")}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {canWrite && open ? (
                <>
                  <LabelledField label={t("Status")}>
                    <Choice label={t("Status")} value={ticket.status} options={options(statusLabels, t).filter((option) => option.value !== "closed")} onChange={(value) => actions.setTicketStatus(ticket.id, value as Ticket["status"])} />
                  </LabelledField>
                  <LabelledField label={t("Assignee")}>
                    <Choice label={t("Assignee")} value={ticket.assigneeId ?? "unassigned"}
                      options={[{ value: "unassigned", label: t("Unassigned") }, ...state.team.filter((person) => person.status === "active").map((person) => ({ value: person.id, label: person.name }))]}
                      onChange={(value) => actions.assignTicket(ticket.id, value === "unassigned" ? undefined : value)}
                    />
                  </LabelledField>
                  <LabelledField label={t("Priority")}>
                    <Choice label={t("Priority")} value={ticket.priority} options={options(priorityLabels, t)} onChange={(value) => actions.updateTicket(ticket.id, { priority: value as Ticket["priority"] })} />
                  </LabelledField>
                </>
              ) : (
                <dl className="space-y-3">
                  <div className="flex items-center justify-between gap-2"><dt className="text-muted-foreground">{t("Assignee")}</dt><dd>{assignee?.name ?? t("Unassigned")}</dd></div>
                  <div className="flex items-center justify-between gap-2"><dt className="text-muted-foreground">{t("Priority")}</dt><dd><Priority value={ticket.priority} /></dd></div>
                </dl>
              )}
              <dl className="space-y-3 border-t border-border pt-3">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <dt className="text-muted-foreground">{t("First response SLA")}</dt><dd><TicketSla ticket={ticket} now={now} /></dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{t("Channel")}</dt><dd>{t(channelLabels[ticket.channel])}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{t("Created")}</dt><dd><bdi><time dateTime={ticket.createdAt} className="tabular-nums">{when(ticket.createdAt, readerLanguage)}</time></bdi></dd>
                </div>
                {ticket.tags.length > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("Tags")}</dt>
                    <dd className="flex flex-wrap justify-end gap-1">{ticket.tags.map((tag) => <Badge key={tag} variant="secondary">{peopleTextOrSelf(readerLanguage, tag)}</Badge>)}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>
          {requester && (
            <Card className="gap-3">
              <CardHeader><CardTitle render={<h2 />}>{t("Requester")}</CardTitle></CardHeader>
              <CardContent className="flex min-w-0 items-start gap-3">
                <PersonAvatar person={requester} size="md" />
                <div className="min-w-0">
                  <InlineLink to={`/crm/contacts/${requester.id}`}>{requester.name}</InlineLink>
                  <p className="break-all text-muted-foreground">{requester.email}</p>
                  {company && <InlineLink to={`/crm/companies/${company.id}`} className="mt-1 text-[12px] font-medium">{company.name}</InlineLink>}
                </div>
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
      {canWrite && (
        <>
          <AlertDialog open={closing} onOpenChange={setClosing}>
            <AlertDialogBackdrop />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("Close ticket #{number}?", { number: ticket.number })}</AlertDialogTitle>
                <AlertDialogDescription>{t("Reopen this ticket if a new reply or internal note is needed.")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogClose>{t("Keep open")}</AlertDialogClose>
                <AlertDialogClose variant="destructive" data-agent-confirm={`Closes ticket #${ticket.number}`} onClick={() => actions.setTicketStatus(ticket.id, "closed")}>
                  {t("Close ticket")}
                </AlertDialogClose>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <MergeTicketDialog ticket={ticket} open={merging} onOpenChange={setMerging} onMerge={(into) => {
            actions.mergeTickets(ticket.id, into)
            router.navigate(`${path}/${into}`)
          }} />
        </>
      )}
    </div>
  )
}

function TicketComposer({ ticket }: { ticket: Ticket }) {
  const { state, actions } = useStore()
  const t = usePeopleT()
  const [mode, setMode] = React.useState<"reply" | "note">("reply")
  const [drafts, setDrafts] = React.useState({ reply: "", note: "" })
  const [macroStatus, setMacroStatus] = React.useState<Ticket["status"] | null>(null)
  const [draft, internal] = [drafts[mode], mode === "note"] as const
  const setDraft = (value: string) => setDrafts((before) => ({ ...before, [mode]: value }))
  const status = !internal && macroStatus && macroStatus !== ticket.status ? macroStatus : null

  return (
    <form className="space-y-3 border-t border-border p-[var(--card-padding,1.25rem)]" onSubmit={(event) => {
      event.preventDefault()
      if (!draft.trim()) return
      actions.replyToTicket(ticket.id, draft.trim(), { internal, status: status ?? undefined })
      setDraft("")
      if (!internal) setMacroStatus(null)
    }}>
      <SegmentedControl aria-label={t("Message type")} value={mode} onValueChange={(value) => {
        if (value === "reply" || value === "note") setMode(value)
      }}>
        <SegmentedControlItem value="reply">{t("Reply")}</SegmentedControlItem>
        <SegmentedControlItem value="note">{t("Internal note")}</SegmentedControlItem>
      </SegmentedControl>
      <Textarea
        aria-label={internal ? t("Internal note") : t("Reply to requester")}
        className="min-h-24"
        placeholder={internal ? t("Add a note visible to your team…") : t("Reply to the requester…")}
        value={draft}
        onChange={(event) => setDraft(event.currentTarget.value)}
      />
      <div className="flex flex-wrap items-center gap-2">
        {!internal && state.savedReplies.length > 0 && (
          <Menu>
            <MenuTrigger render={<Button type="button" />}>{t("Macros")}</MenuTrigger>
            <MenuContent align="start" className="max-w-80">
              {state.savedReplies.map((reply) => (
                <MenuItem key={reply.id} value={reply.id} className="h-auto py-1.5" onClick={() => {
                  setDraft(draft.trim() ? `${draft.trim()}\n\n${reply.body}` : reply.body)
                  setMacroStatus(reply.status ?? null)
                }}>
                  <span className="flex min-w-0 flex-col">
                    <span>{reply.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {reply.status ? t("Inserts the reply and sets {status}", { status: t(statusLabels[reply.status]) }) : t("Inserts the reply")}
                    </span>
                  </span>
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
        )}
        {status && (
          <span className="inline-flex h-7 items-center gap-1 rounded-full bg-muted ps-3 pe-1 text-xs">
            {t("Then set status to {status}", { status: t(statusLabels[status]) })}
            <Button type="button" variant="ghost" size="icon" className="size-5 rounded-full" aria-label={t("Keep the current status")} onClick={() => setMacroStatus(null)}>
              <X {...icon} className="size-3" />
            </Button>
          </span>
        )}
        <Button type="submit" variant="primary" className="ms-auto" disabled={!draft.trim()} data-agent-confirm={internal
          ? `Adds an internal note to ticket #${ticket.number}: “${draft.trim()}”`
          : `Sends a reply to the requester on ticket #${ticket.number}${status ? ` and sets it to ${statusLabels[status]}` : ""}: “${draft.trim()}”`}>
          {!internal && <ArrowUp {...icon} />}{internal ? t("Add note") : t("Send reply")}
        </Button>
      </div>
    </form>
  )
}

function MergeTicketDialog({ ticket, open, onOpenChange, onMerge }: { ticket: Ticket; open: boolean; onOpenChange: (open: boolean) => void; onMerge: (id: string) => void }) {
  const { state } = useStore()
  const t = usePeopleT()
  const [target, setTarget] = React.useState<string | null>(null)
  const candidates = state.tickets.filter((row) => row.id !== ticket.id && !row.mergedIntoId && row.status !== "closed").sort(activityOrder)
  const destination = candidates.find((row) => row.id === target)

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (!next) setTarget(null)
      onOpenChange(next)
    }}>
      <DialogBackdrop />
      <DialogContent>
        <div className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("Merge ticket #{number}", { number: ticket.number })}</DialogTitle>
            <DialogDescription>{t("Copy the conversation into another ticket and close this one. This can’t be undone.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Destination ticket")}>
            <Choice label={t("Destination ticket")} value={target} placeholder={t("Choose a ticket")} onChange={setTarget}
              options={candidates.map((row) => ({ value: row.id, label: `#${row.number} · ${row.subject}` }))}
            />
          </LabelledField>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button variant="destructive" disabled={!destination} data-agent-confirm={destination ? `Merges ticket #${ticket.number} into #${destination.number} and closes #${ticket.number}` : undefined} onClick={() => destination && onMerge(destination.id)}>
              {t("Merge tickets")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export const ticketsRoutes: RouteDef[] = [
  { pattern: path, title: "Tickets", permission: "support:read", render: () => <TicketsPage /> },
  {
    pattern: `${path}/:id`, title: "Ticket", permission: "support:read",
    crumbs: () => [{ label: "Tickets", to: path }, { label: "Ticket" }],
    render: ({ params }) => <TicketDetailPage key={params.id} id={params.id} />,
  },
]
