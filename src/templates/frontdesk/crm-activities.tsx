"use client"

import { CalendarDays, NotebookPen, Phone, Plus } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable } from "./table"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "@/components/ui/timeline"

import { counted, fill, type Translate } from "./crm-strings"
import { asciiDigits, crmNow } from "./crm-values"
import { NOW, type Activity } from "./data"
import { FrontdeskDatePicker } from "./date-picker"
import { ErrorPage } from "./errors"
import { count, date, when } from "./format"
import { useLanguage, useT, type Message } from "./i18n"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { useRouter, type RouteDef } from "./router"
import { can, me, type State, useStore } from "./store"

const path = "/crm/activities"
const activityTypes = {
  call: { label: "Call", icon: Phone },
  meeting: { label: "Meeting", icon: CalendarDays },
  note: { label: "Note", icon: NotebookPen },
} satisfies Record<Activity["type"], { label: Message; icon: typeof Phone }>
const kindsIn = (t: Translate) => Object.entries(activityTypes).map(([value, { label }]) => ({ value, label: t(label) }))
const urlFor = (id: string) => `${path}/${encodeURIComponent(id)}`
const recordUrl = (kind: "companies" | "contacts" | "deals", id: string) => `/crm/${kind}/${encodeURIComponent(id)}`

function ActivityType({ type }: { type: Activity["type"] }) {
  const t = useT()
  const { icon: Glyph, label } = activityTypes[type]
  return <Badge variant="outline"><Glyph {...icon} className="size-3" />{t(label)}</Badge>
}

function contextFor(state: Pick<State, "deals" | "contacts" | "companies" | "team">, activity: Activity) {
  const deal = state.deals.find((row) => row.id === activity.dealId)
  const contact = state.contacts.find((row) => row.id === activity.contactId)
  const company = state.companies.find((row) => row.id === (activity.companyId ?? deal?.companyId ?? contact?.companyId))
  const owner = state.team.find((row) => row.id === activity.ownerId)
  return { deal, contact, company, owner }
}

export function CrmActivityTimeline({ rows }: { rows: Activity[] }) {
  const readerLanguage = useLanguage()
  const t = useT()
  if (!rows.length) return <p className="py-2 text-[13px] text-muted-foreground">{t("No activity has been logged yet.")}</p>
  return (
    <Timeline aria-label={t("Activities")}>
      {rows.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)).map((activity) => (
        <TimelineItem key={activity.id} value={activity.id} className="max-sm:grid-cols-[20px_minmax(0,1fr)]">
          <TimelineMarker />
          <TimelineConnector className="rtl:start-[17.5px] rtl:left-auto" />
          <TimelineTitle><InlineLink to={urlFor(activity.id)} className="max-w-full whitespace-normal text-start">{activity.title}</InlineLink></TimelineTitle>
          <TimelineTime className="max-sm:col-start-2 max-sm:row-start-2 max-sm:text-start">{t(activityTypes[activity.type].label)} · {date(activity.createdAt, readerLanguage)}</TimelineTime>
          {activity.body && <TimelineDescription className="max-sm:row-start-3 break-words">{activity.body}</TimelineDescription>}
        </TimelineItem>
      ))}
    </Timeline>
  )
}

function ActivitiesPage() {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const write = can(state, "crm:write")
  const log = write && router.query.get("log") === "1"
  const { activities, deals, contacts, companies, team } = state
  const rows = React.useMemo(() => {
    return activities.map((activity) => ({ ...activity, ...contextFor({ deals, contacts, companies, team }, activity) }))
  }, [activities, deals, contacts, companies, team])
  const columns = React.useMemo<DataTableColumnDef<(typeof rows)[number]>[]>(() => [
    {
      id: "activity", header: t("Activity"), accessor: (row) => `${row.title} ${row.body} ${t(activityTypes[row.type].label)}`,
      sortValue: (row) => row.title, searchable: true, hideable: false,
      cell: (row) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/70 text-muted-foreground">
            {React.createElement(activityTypes[row.type].icon, icon)}
          </span>
          <span className="flex min-w-0 flex-col">
            <InlineLink to={urlFor(row.id)} className="max-w-full justify-start truncate text-start">{row.title}</InlineLink>
            <span className="truncate text-[12px] text-muted-foreground">{row.company?.name ?? t(activityTypes[row.type].label)}</span>
          </span>
        </div>
      ),
    },
    { id: "type", header: t("Type"), accessor: (row) => row.type, filter: { options: kindsIn(t) }, hideBelow: "md", cell: (row) => <ActivityType type={row.type} /> },
    {
      id: "related", header: t("Related to"), accessor: (row) => [row.deal?.name, row.contact?.name, row.company?.name].filter(Boolean).join(" "),
      searchable: true, hideBelow: "lg",
      cell: (row) => row.deal ? <InlineLink to={recordUrl("deals", row.deal.id)}>{row.deal.name}</InlineLink>
        : row.contact ? <InlineLink to={recordUrl("contacts", row.contact.id)}>{row.contact.name}</InlineLink>
          : row.company ? <InlineLink to={recordUrl("companies", row.company.id)}>{row.company.name}</InlineLink>
            : <span className="text-muted-foreground">—</span>,
    },
    {
      id: "owner", header: t("Logged by"), accessor: (row) => row.owner?.name ?? "", searchable: true, hideBelow: "md",
      cell: (row) => row.owner ? <span className="flex items-center gap-2"><PersonAvatar person={row.owner} />{row.owner.name}</span> : "—",
    },
    { id: "date", header: t("Logged"), accessor: (row) => row.createdAt, align: "end", cell: (row) => <time dateTime={row.createdAt} className="whitespace-nowrap tabular-nums">{date(row.createdAt, readerLanguage)}</time> },
  ], [readerLanguage, t])

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Activities")}
        description={<bdi>{fill(t("{activities} · Calls, meetings and notes"), { activities: counted(t, rows.length, "{count} activity", "{count} activities") })}</bdi>}
        actions={write && <Button variant="primary" onClick={() => router.setQuery({ log: "1" })}><Plus {...icon} />{t("Log activity")}</Button>}
      />
      <DataTable
        label={t("Activities")} columns={columns} data={rows} getRowId={(row) => row.id} selectable={false}
        defaultSort={{ id: "date", direction: "descending" }} defaultPageSize={10} pageSizes={[10, 20, 50]}
        searchPlaceholder={t("Search activities…")} emptyTitle={t("No activities found")}
        emptyDescription={t("Try another search or clear the filters.")}
        className="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
      />
      {log && <ActivityDialog close={() => router.setQuery({ log: null, company: null, contact: null, deal: null })} />}
    </div>
  )
}

function ActivityPage({ id }: { id: string }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = useT()
  const activity = state.activities.find((row) => row.id === id)
  if (!activity) return <ErrorPage code="404" />

  const { company, contact, deal, owner } = contextFor(state, activity)
  return (
    <div className={pageStack}>
      <PageHeader
        title={<bdi>{activity.title}</bdi>}
        description={<time dateTime={activity.createdAt}>{when(activity.createdAt, readerLanguage)} UTC</time>}
        back={{ to: path, label: t("Activities") }}
        badges={<ActivityType type={activity.type} />}
      />
      <div className="grid min-w-0 gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader><CardTitle render={<h2 />}>{t("Activity")}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{activity.body || t("No notes recorded.")}</p>
            {owner && (
              <div className="flex items-center gap-2 border-t border-border pt-4">
                <PersonAvatar person={owner} size="md" />
                <div className="text-[13px]"><div className="font-medium">{owner.name}</div><div className="text-xs text-muted-foreground">{t("Logged by")}</div></div>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle render={<h2 />}>{t("Related records")}</CardTitle></CardHeader>
          <CardContent>
            <dl className="divide-y divide-border text-[13px]">
              {[
                [t("Company"), company?.name, company && recordUrl("companies", company.id)],
                [t("Contact"), contact?.name, contact && recordUrl("contacts", contact.id)],
                [t("Deal"), deal?.name, deal && recordUrl("deals", deal.id)],
                ...(activity.duration ? [[t("Duration"), fill(t("{minutes} min"), { minutes: count(activity.duration, readerLanguage) }), undefined]] : []),
              ].map(([label, value, to]) => (
                <div key={label} className="grid grid-cols-[minmax(5rem,1fr)_minmax(0,2fr)] items-baseline gap-2 py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-words">{to && value ? <InlineLink to={to} className="whitespace-normal text-start">{value}</InlineLink> : value ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ActivityDialog({ close }: { close: () => void }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const initialDeal = state.deals.find((row) => row.id === router.query.get("deal"))
  const initialContact = state.contacts.find((row) => row.id === (initialDeal?.contactId ?? router.query.get("contact")))
  const initialCompany = state.companies.find((row) => row.id === (initialDeal?.companyId ?? initialContact?.companyId ?? router.query.get("company")))
  const today = new Date(NOW).toISOString().slice(0, 10)
  const [type, setType] = React.useState<Activity["type"]>("call")
  const [title, setTitle] = React.useState("")
  const [body, setBody] = React.useState("")
  const [day, setDay] = React.useState<string | null>(today)
  const [minutes, setMinutes] = React.useState("")
  const [companyId, setCompany] = React.useState(initialCompany?.id ?? "none")
  const [contactId, setContact] = React.useState(initialContact?.id ?? "none")
  const [dealId, setDeal] = React.useState(initialDeal?.id ?? "none")
  const [errors, setErrors] = React.useState<{ title?: string; day?: string; minutes?: string; save?: string }>({})
  const companies = state.companies
  const contacts = state.contacts.filter((row) => companyId === "none" || row.companyId === companyId)
  const deals = state.deals.filter((row) => companyId === "none" || row.companyId === companyId)

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: typeof errors = {}
    const duration = type !== "note" && minutes.trim() !== "" ? Number(asciiDigits(minutes)) : undefined
    if (!title.trim()) next.title = t("Enter a title.")
    if (!day || !Number.isFinite(Date.parse(day)) || event.currentTarget.querySelector("input:invalid")) {
      next.day = t("Enter a valid activity date.")
    }
    if (duration !== undefined && (!Number.isInteger(duration) || duration < 1 || duration > 1440)) next.minutes = t("Enter 1 to 1,440 minutes.")
    setErrors(next)
    if (Object.keys(next).length || !day) return
    const owner = me(state)
    if (!owner) return
    const at = day === today
      ? `${day}${new Date(crmNow()).toISOString().slice(10)}`
      : new Date(day + "T12:00:00Z").toISOString()
    try {
      const activity = actions.logActivity({
        type, title: title.trim(), body: body.trim(), ownerId: owner.id,
        companyId: companyId === "none" ? undefined : companyId,
        contactId: contactId === "none" ? undefined : contactId,
        dealId: dealId === "none" ? undefined : dealId,
        createdAt: at, completedAt: at, duration,
      }, "log")
      router.navigate(urlFor(activity.id))
    } catch (error) {
      setErrors({ save: error instanceof Error ? error.message : t("Could not log the activity.") })
    }
  }

  const options = (rows: { id: string; name: string }[]) => [{ value: "none", label: t("None") }, ...rows.map((row) => ({ value: row.id, label: row.name }))]
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogBackdrop />
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader className="mb-4">
          <DialogTitle>{t("Log activity")}</DialogTitle>
          <DialogDescription><bdi>{t("Record a call, meeting or note and link it to your CRM records.")}</bdi></DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <LabelledField label={t("Type")}><Choice label={t("Type")} value={type} options={kindsIn(t)} onChange={(value) => setType(value as Activity["type"])} /></LabelledField>
            <LabelledField label={t("Activity date")} error={errors.day}><FrontdeskDatePicker label={t("Activity date")} value={day} onChange={setDay} /></LabelledField>
          </div>
          <LabelledField label={t("Title")} error={errors.title}><Input value={title} onChange={(event) => setTitle(event.target.value)} autoFocus maxLength={140} /></LabelledField>
          <LabelledField label={t("Notes")}><Textarea rows={3} value={body} onChange={(event) => setBody(event.target.value)} placeholder={t("What happened and what comes next?")} /></LabelledField>
          <div className="grid gap-3 sm:grid-cols-2">
            <LabelledField label={t("Company")}>
              <Choice label={t("Company")} value={companyId} options={options(companies)} onChange={(id) => { setCompany(id); setContact("none"); setDeal("none") }} />
            </LabelledField>
            <LabelledField label={t("Contact")}>
              <Choice label={t("Contact")} value={contactId} options={options(contacts)} onChange={(id) => {
                setContact(id)
                const contact = contacts.find((row) => row.id === id)
                if (companyId === "none" && contact?.companyId) setCompany(contact.companyId)
              }} />
            </LabelledField>
            <LabelledField label={t("Deal")}>
              <Choice label={t("Deal")} value={dealId} options={options(deals)} onChange={(id) => {
                setDeal(id)
                const deal = deals.find((row) => row.id === id)
                if (deal) {
                  const contact = state.contacts.find((row) => row.id === contactId)
                  setCompany(deal.companyId)
                  if (contact?.companyId !== deal.companyId) setContact(deal.contactId ?? "none")
                }
              }} />
            </LabelledField>
            {type !== "note" && <LabelledField label={t("Duration (minutes)")} error={errors.minutes}><Input inputMode="numeric" value={minutes} onChange={(event) => setMinutes(event.target.value)} placeholder={t("Optional")} /></LabelledField>}
          </div>
          {errors.save && <p role="alert" className="text-sm text-destructive">{errors.save}</p>}
          <DialogFooter className="gap-2">
            <DialogClose render={<Button type="button" />}>{t("Cancel")}</DialogClose>
            <Button variant="primary" type="submit">{t("Log activity")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export const crmActivitiesRoutes: RouteDef[] = [
  { pattern: path, title: "Activities", permission: "crm:read", render: () => <ActivitiesPage /> },
  {
    pattern: `${path}/:id`, title: "Activity", permission: "crm:read",
    crumbs: () => [{ label: "Activities", to: path }, { label: "Activity" }],
    render: ({ params }) => <ActivityPage key={params.id} id={params.id} />,
  },
]
