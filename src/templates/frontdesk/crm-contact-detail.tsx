"use client"

import { Pencil, Plus } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
  DescriptionListValue,
} from "@/components/ui/description-list"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

import { CrmActivityTimeline } from "./crm-activities"
import { ContactSheet } from "./crm-contact-sheet"
import { lastContactAt } from "./crm-values"
import type { Contact, Task } from "./data"
import { ErrorPage } from "./errors"
import { counted, fill } from "./crm-strings"
import { count, date, money } from "./format"
import { translate, useLanguage, useT, type Message } from "./i18n"
import { icon, InlineLink, linkLook, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter } from "./router"
import { can, useStore } from "./store"

const taskStatus = {
  backlog: "Backlog",
  todo: "To do",
  "in-progress": "In progress",
  review: "In review",
  done: "Done",
} as const satisfies Record<Task["status"], Message>

type RelatedRow = {
  id: string
  title: string
  to: string
  description?: string
  detail?: React.ReactNode
}

function RelatedRecords({ rows, empty }: { rows: RelatedRow[]; empty: string }) {
  if (!rows.length) return (
    <Empty className="min-h-24 py-6">
      <EmptyHeader><EmptyTitle>{empty}</EmptyTitle></EmptyHeader>
    </Empty>
  )
  return (
    <ul role="list" className="divide-y divide-border text-[13px]">
      {rows.map((row) => (
        <li key={row.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0">
            <InlineLink to={row.to} className="max-w-full whitespace-normal text-start [overflow-wrap:anywhere]">{row.title}</InlineLink>
            {row.description && <p className="mt-0.5 text-[12px] text-muted-foreground">{row.description}</p>}
          </div>
          {row.detail && <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{row.detail}</span>}
        </li>
      ))}
    </ul>
  )
}

function DetailField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <DescriptionListItem>
      <DescriptionListTerm>{label}</DescriptionListTerm>
      <DescriptionListDetails><DescriptionListValue>{children}</DescriptionListValue></DescriptionListDetails>
    </DescriptionListItem>
  )
}

export function ContactBadge({ status }: { status: Contact["status"] }) {
  const t = useT()
  return <Badge variant={status === "active" ? "success" : "secondary"}>{t(status === "active" ? "Active" : "Inactive")}</Badge>
}

export function ContactDetailPage({ id }: { id: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const [editing, setEditing] = React.useState(false)
  const dealsTab = React.useRef<HTMLButtonElement>(null)
  const notesTab = React.useRef<HTMLButtonElement>(null)
  const pendingFocus = React.useRef<"deals" | "notes">(undefined)
  const currentTab = router.query.get("tab")
  React.useLayoutEffect(() => {
    if (pendingFocus.current !== currentTab) return
    pendingFocus.current = undefined
    const selectedTab = currentTab === "deals" ? dealsTab.current : notesTab.current
    selectedTab?.focus()
  }, [currentTab])

  function openPreview(next: "deals" | "notes") {
    pendingFocus.current = next
    router.setQuery({ tab: next })
  }

  const contact = state.contacts.find((row) => row.id === id)
  if (!contact) return <ErrorPage code="404" />

  const company = state.companies.find((row) => row.id === contact.companyId)
  const owner = state.team.find((member) => member.id === contact.ownerId)
  const activities = state.activities.filter((row) => row.contactId === id)
  const deals = state.deals.filter((row) => row.contactId === id)
  const stages = new Map(state.dealStages.map((stage) => [stage.id, stage]))
  const openDeals = deals.filter((deal) => stages.get(deal.stageId)?.kind === "open")
  const lastContact = lastContactAt(activities)
  const lifetime = can(state, "billing:read") ? state.invoices.reduce((total, invoice) =>
    invoice.contactId === id && invoice.status === "paid" ? total + invoice.total : total, 0) : null
  const dealRows: RelatedRow[] = deals.map((deal) => {
    const stage = stages.get(deal.stageId)
    return {
      id: deal.id, title: deal.name, to: `/crm/deals/${encodeURIComponent(deal.id)}`,
      description: stage ? translate(language, stage.name) : undefined,
      detail: <bdi>{money(deal.value, language)}</bdi>,
    }
  })
  const canReadNotes = can(state, "notes:read")
  const canReadTasks = can(state, "tasks:read")
  const canReadMail = can(state, "mail:read")
  const notes = canReadNotes ? state.notes.filter((row) => row.contactId === id) : []
  const tasks = canReadTasks ? state.tasks.filter((row) => row.contactId === id) : []
  const emails = canReadMail
    ? state.mailThreads.filter((row) => row.participants.some((email) => email.toLowerCase() === contact.email.toLowerCase()))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    : []
  const canEdit = can(state, "crm:write")
  const tabs = [
    { id: "timeline", label: t("Timeline") },
    { id: "deals", label: t("Deals") },
    { id: "notes", label: t("Notes") },
    ...(canReadTasks ? [{ id: "tasks", label: t("Tasks") }] : []),
    ...(canReadMail ? [{ id: "emails", label: t("Emails") }] : []),
  ]
  const tab = tabs.find((item) => item.id === currentTab)?.id ?? "timeline"
  const activityPath = `/crm/activities?log=1&contact=${encodeURIComponent(id)}`

  return (
    <div className={pageStack}>
      <PageHeader
        title={contact.name}
        back={{ to: "/crm/contacts", label: t("Contacts") }}
        description={contact.title ? translate(language, contact.title) : company?.name}
        lead={<PersonAvatar person={contact} size="lg" />}
        badges={<ContactBadge status={contact.status} />}
        actions={canEdit && <Button onClick={() => setEditing(true)}><Pencil {...icon} />{t("Edit contact")}</Button>}
      />

      <Card className="gap-0 [--card-padding:0.875rem] sm:[--card-padding:1rem]">
        <CardContent>
          <dl className={`grid grid-cols-2 gap-4 sm:divide-x sm:divide-border ${lifetime !== null ? "sm:grid-cols-3" : ""}`}>
            {[
              { label: t("Open deals"), value: count(openDeals.length, language) },
              { label: t("Last contact"), value: lastContact ? date(lastContact, language) : "—" },
              ...(lifetime === null ? [] : [{ label: t("Lifetime value"), value: money(lifetime, language) }]),
            ].map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-col gap-1 sm:pe-4">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-[15px] font-semibold tracking-tight tabular-nums"><bdi>{value}</bdi></dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <div className="grid min-w-0 items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.44fr)]">
        <Tabs
          value={tab}
          onValueChange={(next) => router.setQuery({ tab: next === "timeline" ? null : next })}
          className="min-w-0"
        >
          <div className="max-w-full overflow-x-auto p-0.5">
            <TabsList aria-label={t("Contact")}>
              {tabs.map(({ id: value, label }) => <TabsTab key={value} value={value} ref={value === "deals" ? dealsTab : value === "notes" ? notesTab : undefined}>{label}</TabsTab>)}
            </TabsList>
          </div>
          <TabsPanel value="timeline" className="mt-3">
            <Card>
              <CardHeader>
                <CardTitle render={<h2 />}>{t("Timeline")}</CardTitle>
                {canEdit && <CardAction><Button size="sm" render={<a {...linkProps(router, activityPath)} />}><Plus {...icon} />{t("Log activity")}</Button></CardAction>}
              </CardHeader>
              <CardContent>
                {activities.length ? <CrmActivityTimeline rows={activities} /> : (
                  <Empty className="min-h-24 py-6">
                    <EmptyHeader>
                      <EmptyTitle>{t("No activity yet")}</EmptyTitle>
                      <EmptyDescription>{t("Calls, meetings and notes for this contact will appear here.")}</EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </CardContent>
            </Card>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle render={<h2 />}>{t("Deals")}</CardTitle>
                  <CardAction><Button size="sm" variant="ghost" onClick={() => openPreview("deals")}>{t("All deals")}</Button></CardAction>
                </CardHeader>
                <CardContent>
                  <RelatedRecords empty={t("No deals for this contact")} rows={dealRows.slice(0, 2)} />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle render={<h2 />}>{t("Notes")}</CardTitle>
                  <CardAction><Button size="sm" variant="ghost" onClick={() => openPreview("notes")}>{t("All notes")}</Button></CardAction>
                </CardHeader>
                <CardContent>
                  {contact.notes ? <p className="line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">{contact.notes}</p> : (
                    <RelatedRecords empty={t("No notes for this contact")} rows={notes.slice(0, 1).map((note) => ({
                      id: note.id, title: note.title, to: `/notes/${encodeURIComponent(note.id)}`, detail: date(note.updatedAt, language),
                    }))} />
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsPanel>
          <TabsPanel value="deals" className="mt-3">
            <Card>
              <CardHeader><CardTitle render={<h2 />}>{t("Deals")}</CardTitle></CardHeader>
              <CardContent>
                <RelatedRecords empty={t("No deals for this contact")} rows={dealRows} />
              </CardContent>
            </Card>
          </TabsPanel>
          <TabsPanel value="notes" className="mt-3">
            <Card>
              <CardHeader><CardTitle render={<h2 />}>{t("Notes")}</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-4">
                {contact.notes && <p className="text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{contact.notes}</p>}
                {(notes.length > 0 || !contact.notes) && (
                  <RelatedRecords empty={t("No notes for this contact")} rows={notes.map((row) => ({
                    id: row.id, title: row.title, to: `/notes/${encodeURIComponent(row.id)}`, detail: date(row.updatedAt, language),
                  }))} />
                )}
              </CardContent>
            </Card>
          </TabsPanel>
          {canReadTasks && (
            <TabsPanel value="tasks" className="mt-3">
              <Card>
                <CardHeader><CardTitle render={<h2 />}>{t("Tasks")}</CardTitle></CardHeader>
                <CardContent>
                  <RelatedRecords empty={t("No tasks for this contact")} rows={tasks.map((row) => ({
                    id: row.id,
                    title: row.title,
                    to: `/tasks/${encodeURIComponent(row.id)}`,
                    description: row.dueAt ? fill(t("Due {date}"), { date: date(row.dueAt, language) }) : undefined,
                    detail: <Badge variant={row.status === "done" ? "success" : "secondary"}>{t(taskStatus[row.status])}</Badge>,
                  }))} />
                </CardContent>
              </Card>
            </TabsPanel>
          )}
          {canReadMail && (
            <TabsPanel value="emails" className="mt-3">
              <Card>
                <CardHeader><CardTitle render={<h2 />}>{t("Emails")}</CardTitle></CardHeader>
                <CardContent>
                  <RelatedRecords empty={t("No emails with this contact")} rows={emails.map((row) => ({
                    id: row.id,
                    title: row.subject,
                    to: `/mail/${encodeURIComponent(row.id)}`,
                    description: counted(t, row.messages.length, "{count} message", "{count} messages"),
                    detail: date(row.updatedAt, language),
                  }))} />
                </CardContent>
              </Card>
            </TabsPanel>
          )}
        </Tabs>

        <aside aria-label={t("Contact")}>
          <Card>
            <CardHeader><CardTitle render={<h2 />}>{t("Contact details")}</CardTitle></CardHeader>
            <CardContent>
              <DescriptionList layout="stacked" className="[--description-list-gap:0.5rem] [&>div:first-child]:pt-0">
                <DetailField label={t("Email")}>
                  <Button variant="ghost" size="sm" className={`${linkLook} max-w-full whitespace-normal text-start font-medium [overflow-wrap:anywhere]`}
                    render={<a href={`mailto:${encodeURIComponent(contact.email).replace("%40", "@")}`} />}>
                    <bdi>{contact.email}</bdi>
                  </Button>
                </DetailField>
                {contact.phone && <DetailField label={t("Phone")}><bdi>{contact.phone}</bdi></DetailField>}
                {company && <DetailField label={t("Company")}><InlineLink to={`/crm/companies/${encodeURIComponent(company.id)}`}>{company.name}</InlineLink></DetailField>}
                {owner && (
                  <DetailField label={t("Owner")}>
                    <span className="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span>
                  </DetailField>
                )}
                {contact.tags.length > 0 && (
                  <DetailField label={t("Tags")}>
                    <span className="flex flex-wrap gap-1">{contact.tags.map((tag) => <Badge key={tag} variant="outline">{translate(language, tag)}</Badge>)}</span>
                  </DetailField>
                )}
                <DetailField label={t("Added")}><time dateTime={contact.createdAt}>{date(contact.createdAt, language)}</time></DetailField>
              </DescriptionList>
            </CardContent>
          </Card>
        </aside>
      </div>
      {canEdit && <ContactSheet contact={contact} open={editing} onClose={() => setEditing(false)} />}
    </div>
  )
}
