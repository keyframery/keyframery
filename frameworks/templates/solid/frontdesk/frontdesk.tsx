/** Larkspur workspace. All records are local to one mounted preview. */
import { createMemo, createSignal, For } from "solid-js"
import { Pipeline } from "./pipeline"
import { EventCalendar, type CalendarEvent } from "@/components/keyframery/event-calendar"
import { Switch } from "@/components/keyframery/switch"
import { Button } from "@/components/keyframery/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Account, Choices, createRouter, Field, Form, Grid, Heading, Numbers, Panel, Shell, text, Trend, type Navigation } from "../admin"
import * as seed from "./data"

const money = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
const date = (iso: string) => iso.slice(0, 10)
const collections = {
  mail: seed.mailThreads, chat: [...seed.channels, ...seed.directMessages], calendar: seed.events,
  tasks: seed.tasks, projects: seed.projects, files: seed.files, notes: seed.notes,
  contacts: seed.contacts, companies: seed.companies, deals: seed.deals, leads: seed.leads, activities: seed.activities,
  invoices: seed.invoices, subscriptions: seed.subscriptions, tickets: seed.tickets, "help-center": seed.articles,
  users: seed.team, hiring: seed.candidates, blog: seed.posts, feed: seed.feed, notifications: seed.notifications,
}
type Kind = keyof typeof collections
type RecordView = { id: string; [field: string]: unknown }
type Page = { group: string; title: string; to: string; permission?: seed.Domain; columns: string[]; pick?: Record<string, string[]> }
const pages: Record<Kind, Page> = {
  mail: { group: "Apps", title: "Mail", to: "/mail", permission: "mail", columns: ["subject", "folder", "updatedAt"], pick: { folder: ["inbox", "archive", "sent", "drafts", "spam", "trash"] } },
  chat: { group: "Apps", title: "Chat", to: "/chat", permission: "chat", columns: ["name","unread"] },
  calendar: { group: "Apps", title: "Calendar", to: "/calendar", permission: "calendar", columns: ["title", "start", "end", "location"] },
  tasks: { group: "Apps", title: "Tasks", to: "/tasks", permission: "tasks", columns: ["title","status","priority"], pick: { status: seed.boardColumns.map(c => c.id), priority: ["low","normal","high","urgent"] } },
  projects: { group: "Apps", title: "Projects", to: "/projects", permission: "projects", columns: ["name","status","dueAt"], pick: { status: ["planning", "active", "on-hold", "complete"] } },
  files: { group: "Apps", title: "Files", to: "/files", permission: "files", columns: ["name","type","size","updatedAt"] },
  notes: { group: "Apps", title: "Notes", to: "/notes", permission: "notes", columns: ["title","updatedAt"] },
  contacts: { group: "CRM", title: "Contacts", to: "/crm/contacts", permission: "crm", columns: ["name", "companyId", "email", "status"], pick: { status: ["active", "inactive"] } },
  companies: { group: "CRM", title: "Companies", to: "/crm/companies", permission: "crm", columns: ["name", "domain", "industry", "status"], pick: { status: ["prospect","customer","former"] } },
  deals: { group: "CRM", title: "Deals", to: "/crm/deals", permission: "crm", columns: ["name", "companyId", "stageId", "value", "probability"], pick: { stageId: seed.dealStages.map(s => s.id) } },
  leads: { group: "CRM", title: "Leads", to: "/crm/leads", permission: "crm", columns: ["name","company","email","source","status"], pick: { status: ["new","contacted","qualified","converted","unqualified"] } },
  activities: { group: "CRM", title: "Activities", to: "/crm/activities", permission: "crm", columns: ["title", "type", "createdAt"] },
  invoices: { group: "Billing", title: "Invoices", to: "/billing/invoices", permission: "billing", columns: ["number","companyId","status","dueAt","total"], pick: { status: ["draft","sent","overdue","paid","void"] } },
  subscriptions: { group: "Billing", title: "Subscriptions", to: "/billing/subscriptions", permission: "billing", columns: ["companyId","planId","status","mrr","renewsAt"], pick: { status: ["active","trialing","paused","canceled"] } },
  tickets: { group: "Support", title: "Tickets", to: "/support/tickets", permission: "support", columns: ["subject","companyId","status","priority","updatedAt"], pick: { status: ["open","pending","resolved","closed"], priority: ["low","normal","high","urgent"] } },
  "help-center": { group: "Support", title: "Help center", to: "/help-center", columns: ["title", "helpful"] },
  users: { group: "Team", title: "Users", to: "/team/users", permission: "team", columns: ["name","title","email","role","status"], pick: { role: seed.roles.map(r => r.id) } },
  hiring: { group: "Team", title: "Hiring", to: "/team/hiring", permission: "hiring", columns: ["name","jobId","stage","location"], pick: { stage: seed.candidateStages.map(s => s.id) } },
  blog: { group: "Team", title: "Blog", to: "/team/blog", permission: "blog", columns: ["title","status","updatedAt"], pick: { status: ["draft","scheduled","published"] } },
  feed: { group: "Team", title: "Feed", to: "/team/feed", columns: ["title","kind","at"] },
  notifications: { group: "Workspace", title: "Notifications", to: "/notifications", columns: ["title","kind","at","read"] },
}
const kinds = Object.keys(pages) as Kind[]
const headings: Record<string, string> = { companyId: "Company", stageId: "Stage", jobId: "Opening", planId: "Plan", mrr: "MRR", updatedAt: "Updated", dueAt: "Due", createdAt: "Created", renewsAt: "Renewal" }
const heading = (key: string) => headings[key] ?? key[0].toUpperCase() + key.slice(1)
const dashboards = ["Overview", "Analytics", "Sales", "Revenue", "Projects", "Support", "Files"]
const authRoutes = ["/sign-in", "/sign-up", "/two-step", "/verify", "/forgot-password", "/reset-password", "/signed-out", "/lock-screen"]

export function Frontdesk(props: { basePath?: string; askEndpoint?: string | null } = {}) {
  const router = createRouter(props.basePath)
  const { path, go } = router
  const [data, setData] = createSignal(collections)
  const [role, setRole] = createSignal(seed.roles[0])
  const [workspace, setWorkspace] = createSignal(seed.settings.name)
  const [integrations, setIntegrations] = createSignal(seed.integrations)
  const [plan, setPlan] = createSignal(seed.workspacePlanId)
  const [profile, setProfile] = createSignal(seed.demoAccount)
  const [keys, setKeys] = createSignal(seed.apiKeys)
  const [account, setAccount] = createSignal(seed.demoMember)
  const can = (domain?: seed.Domain, write = false) => !domain || role().permissions.includes(`${domain}:${write ? "write" : "read"}`)
  const rows = (kind: Kind): RecordView[] => data()[kind]
  const nav = createMemo<Navigation>(() => [
    { label: "Dashboards", links: dashboards.map((label, i) => ({ label, to: i ? "/dashboards/" + label.toLowerCase() : "/" })) },
    ...["Apps", "CRM", "Billing", "Support", "Team", "Workspace"].map(label => ({
      label, links: kinds.map(kind => pages[kind]).filter(p => p.group === label && can(p.permission)).map(p => ({ label: p.title, to: p.to })),
    })).filter(section => section.links.length),
    { label: "Account", links: [
      { label: "Roles & permissions", to: "/team/roles" }, { label: "Settings", to: "/settings" },
      { label: "Security", to: "/settings/security" }, { label: "Billing & plans", to: "/settings/billing" },
      { label: "Notification settings", to: "/settings/notifications" }, { label: "API keys", to: "/settings/api-keys" },
      { label: "Data export", to: "/settings/data-export" },
      { label: "Appearance", to: "/settings/appearance" }, { label: "Connections", to: "/settings/connections" },
      { label: "Pricing", to: "/pricing" }, { label: "FAQ", to: "/faq" }, { label: "Sign out", to: "/sign-in" },
    ] },
  ])
  function display(field: string, value: unknown) {
    if (value == null) return "—"
    if (field === "companyId") return data().companies.find(row => row.id === value)?.name ?? "—"
    if (field === "planId") return seed.plans.find(row => row.id === value)?.name ?? "—"
    if (field === "jobId") return seed.jobs.find(row => row.id === value)?.title ?? "—"
    if (field === "stageId") return seed.dealStages.find(row => row.id === value)?.name ?? "—"
    if (["value","mrr","total"].includes(field)) return money(Number(value))
    if (field === "probability") return value + "%"
    if (typeof value === "string" && /^\d{4}-\d\d-\d\dT/.test(value)) return date(value)
    return String(value)
  }
  const search = () => kinds.filter(kind => can(pages[kind].permission)).flatMap(kind =>
    rows(kind).map(row => ({
      label: display(pages[kind].columns[0], row[pages[kind].columns[0]]),
      hint: pages[kind].title + " " + (row.email ?? ""), to: pages[kind].to + "/" + row.id,
    })))
  const update = (kind: Kind, id: string, patch: Record<string, unknown>) => {
    if (!can(pages[kind].permission, true)) return
    setData(current => ({ ...current, [kind]: (current[kind] as RecordView[]).map(r => r.id === id ? { ...r, ...patch } : r) }))
  }

  function Dashboard() {
    const view = path().split("/")[2] ?? "overview"
    const [period, setPeriod] = createSignal("30")
    const series = () => seed.traffic.slice(-Number(period()))
    const revenue = () => data().subscriptions.filter(s => s.status === "active").reduce((sum, s) => sum + s.mrr, 0)
    const pipeline = () => data().deals.filter(d => seed.dealStages.find(s => s.id === d.stageId)?.kind === "open")
    const target: Kind = view === "files" ? "files" : view === "projects" ? "projects" : view === "support" ? "tickets" : view === "revenue" ? "subscriptions" : "deals"
    const title = dashboards.find(label => label.toLowerCase() === view) ?? "Overview"
    return <>
      <Heading title={title}>
        <SegmentedControl aria-label="Date range" value={period()} onValueChange={v => v && setPeriod(String(v))}>
          {[7,30,90].map(n => <SegmentedControlItem value={String(n)}>{n} days</SegmentedControlItem>)}
        </SegmentedControl>
      </Heading>
      <Numbers items={[
        ["Monthly recurring revenue", can("billing") ? money(revenue()) : "—"],
        ["Open pipeline", can("crm") ? money(pipeline().reduce((sum,d) => sum + d.value, 0)) : "—"],
        ["New signups", series().reduce((sum,s) => sum + s.signups, 0)],
        ["Open tickets", can("support") ? data().tickets.filter(t => t.status === "open").length : "—"],
      ]} />
      {view === "revenue" && can("billing") ?
        <Trend title="Monthly recurring revenue" labels={seed.mrrHistory.map(m => m.month.slice(0,7))} values={seed.mrrHistory.map(m => m.mrr)} format={money} />
        : <Trend title={view === "analytics" ? "Page views" : "Visitors"} labels={series().map(t => date(t.date))} values={series().map(t => view === "analytics" ? t.views : t.visitors)} format={String} />}
      {can(pages[target].permission) && <Records kind={target} limit={5} />}
    </>
  }

  function Records(props: { kind: Kind; limit?: number }) {
    const kind = props.kind
    const p = pages[kind]
    return <Grid go={go} label={p.title} limit={props.limit} columns={p.columns.map(heading)}
      rows={rows(kind).map(r => ({ to: p.to + "/" + r.id, cells: p.columns.map(key => display(key, r[key])) }))} />
  }

  function Collection(props: { kind: Kind }) {
    const kind = props.kind
    const page = pages[kind]
    const board = kind === "hiring" || kind === "tasks" || kind === "deals"
    const [showBoard, setShowBoard] = createSignal(kind === "calendar")
    const columns = kind === "tasks" ? seed.boardColumns : (kind === "hiring" ? seed.candidateStages : seed.dealStages).map(s => ({ id: s.id, title: s.name }))
    const stage = kind === "tasks" ? "status" : kind === "hiring" ? "stage" : "stageId"
    const meta = kind === "tasks" ? "priority" : kind === "hiring" ? "jobId" : "value"
    const move = (order: Record<string, string[]>) => {
      if (!can(page.permission, true)) return
      const existing = new Map(rows(kind).map(row => [row.id, row]))
      const next = Object.entries(order).flatMap(([to, ids]) => ids.map((id, position) => {
        const row = existing.get(id)!
        if (kind === "tasks") return { ...row, status: to, position }
        if (kind === "deals") return { ...row, stageId: to, probability: seed.dealStages.find(s => s.id === to)?.probability }
        return { ...row, stage: to }
      }))
      setData(current => ({ ...current, [kind]: next }))
    }
    const updateEvents = (events: readonly CalendarEvent[]) => {
      if (!can("calendar",true)) return
      setData(current => ({ ...current, calendar: events.map(event => ({
        ...current.calendar.find(item => item.id === event.id), ...event,
        attendeeIds: event.guests?.map(person => person.id) ?? current.calendar.find(item => item.id === event.id)?.attendeeIds ?? [],
        calendarId: event.calendarId ?? seed.calendars[0].id, createdBy: account().id, description: event.description ?? "",
      })) }))
    }
    return <>
      <Heading title={page.title}>
        {(board || kind === "calendar") && <Button onClick={() => setShowBoard(value => !value)}>{showBoard() ? "List" : board ? "Board" : "Calendar"}</Button>}
        {kind === "deals" && can("crm",true) && <Button variant="primary" onClick={() => go("/wizards/deal")}>Create deal</Button>}
      </Heading>
      {showBoard() ? kind === "calendar" ?
        <EventCalendar label="Larkspur schedule" editable={can("calendar",true)} defaultDate={date(seed.onDay(0))} locale="en-US" timeZone="America/New_York"
          calendars={seed.calendars.map(c => ({ id: c.id, label: c.name, color: c.color }))}
          events={data().calendar as CalendarEvent[]} onEventsChange={updateEvents} /> :
        <Pipeline name={page.title} columns={columns} readOnly={!can(page.permission,true)}
          cards={rows(kind).map(r => ({ id: r.id, title: String(r.name ?? r.title), stage: String(r[stage]), meta: display(meta,r[meta]) }))}
          open={id => go(page.to + "/" + id)} move={move} /> :
        <Records kind={kind} />}
    </>
  }

  function Detail(props: { kind: Kind; id: string }) {
    const { kind, id } = props
    const page = pages[kind]
    const item = () => rows(kind).find(row => row.id === id)!
    if (!item()) return <Missing />
    const write = () => can(page.permission, true)
    const editable = ["name","title","email","description","notes","body","subject"].filter(k => typeof item()[k] === "string" && item()[k])
    const save = (fields: FormData) => {
      const patch: Record<string, unknown> = {}
      for (const k of [...editable, ...Object.keys(page.pick ?? {})]) patch[k] = text(fields, k)
      if (kind === "deals") patch.probability = seed.dealStages.find(s => s.id === patch.stageId)?.probability
      if ("updatedAt" in item()) patch.updatedAt = new Date().toISOString()
      update(kind, id, patch)
      go(page.to)
    }
    const messages = () => (item().messages ?? []) as { body: string; at: string }[]
    return <>
      <Heading title={display(page.columns[0], item()[page.columns[0]])}><Button onClick={() => go(page.to)}>Back to {page.title}</Button></Heading>
      <Panel title={page.title}>
        <dl class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{page.columns.map(k => <div>
          <dt class="text-xs text-muted-foreground">{heading(k)}</dt><dd class="break-words">{display(k,item()[k])}</dd>
        </div>)}</dl>
        {["description","body","notes","summary"].map(k => typeof item()[k] === "string" && <p class="whitespace-pre-line">{String(item()[k])}</p>)}
        {kind === "notifications" && <Button disabled={Boolean(item().read)} onClick={() => update(kind, id, { read: true })}>Mark as read</Button>}
      </Panel>
      {"messages" in item() && <Panel title="Conversation">
        <For each={messages()}>{message => <p class="whitespace-pre-line rounded-lg bg-muted p-3">{message.body}</p>}</For>
        {write() && <Form label="Send reply" submit={form => {
          const message = { id: crypto.randomUUID(), body: text(form, "reply"), at: new Date().toISOString(), authorId: account().id, from: account().email, attachments: [], reactions: [], internal: false, to: item().participants, cc: [], bcc: [] }
          update(kind, id, { messages: [...messages(), message], unread: kind === "chat" ? 0 : false, updatedAt: message.at })
        }}><Field name="reply" label="Reply" /></Form>}
      </Panel>}
      {write() && kind !== "notifications" && kind !== "help-center" && (editable.length > 0 || page.pick) && <Panel title="Edit">
        <Form submit={save}>
          {editable.map(k => <Field name={k} label={heading(k)} type={k === "email" ? "email" : "text"} value={String(item()[k])} />)}
          {Object.entries(page.pick ?? {}).map(([k, values]) => <Choices name={k} label={heading(k)} value={String(item()[k])} options={values.map(v => [v, display(k,v)])} />)}
        </Form>
      </Panel>}
    </>
  }

  function CreateDeal() {
    return <Panel title="Create deal">
      <Form label="Create deal" submit={fields => {
        if (!can("crm",true)) return
        const stage = seed.dealStages.find(s => s.id === text(fields,"stage"))!
        const value = Number(fields.get("value")) * 100
        const name = text(fields,"name")
        const deal: seed.Deal = { id: crypto.randomUUID(), name, companyId: text(fields,"company"), ownerId: account().id,
          stageId: stage.id, probability: stage.probability, value, currency: "USD", createdAt: new Date().toISOString(),
          expectedCloseAt: text(fields, "date"), notes: "", lineItems: [{ id: crypto.randomUUID(), name, quantity: 1, price: value }] }
        setData(current => ({ ...current, deals: [deal, ...current.deals] }))
        go("/crm/deals")
      }}>
        <Field name="name" label="Deal name" />
        <Choices name="company" label="Company" options={data().companies.map(c => [c.id, c.name])} />
        <Choices name="stage" label="Stage" options={seed.dealStages.map(s => [s.id, s.name])} />
        <Field name="value" label="Value in dollars" type="number" min={1} />
        <Field name="date" label="Expected close" type="date" />
      </Form>
    </Panel>
  }

  function Security() {
    return <>
      <Panel title="Security">
        <label class="flex items-center justify-between gap-4">Use two-step verification
          <Switch checked={profile().twoStep} onCheckedChange={twoStep => setProfile(previous => ({ ...previous, twoStep }))} />
        </label>
      </Panel>
      <Panel title="Active sessions">
        <For each={profile().sessions}>{session =>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div><p>{session.device}</p><p class="text-xs text-muted-foreground">{session.browser} · {session.location}</p></div>
            {session.current ? <span>Current session</span> : <Button onClick={() => setProfile(previous => ({
              ...previous, sessions: previous.sessions.filter(row => row.id !== session.id),
            }))}>Sign out device</Button>}
          </div>
        }</For>
      </Panel>
      <Panel title="Recent activity">{profile().securityLog.map(log => <p>{date(log.at)} · {log.title} · {log.detail}</p>)}</Panel>
    </>
  }

  function NotificationSettings() {
    return <Panel title="Notification settings">
      {Object.keys(profile().notifications).map(key => {
        const event = key as seed.NotificationEvent
        return <div class="flex flex-wrap items-center justify-between gap-4">
          <span class="font-medium">{heading(event)}</span>
          <div class="flex gap-5">
            {(["inApp", "email"] as const).map(channel =>
              <label class="flex items-center gap-2 text-xs">
                {channel === "inApp" ? "In app" : "Email"}
                <Switch aria-label={event + " " + channel} checked={profile().notifications[event][channel]}
                  onCheckedChange={checked => setProfile(previous => ({
                    ...previous, notifications: { ...previous.notifications,
                      [event]: { ...previous.notifications[event], [channel]: checked },
                    },
                  }))} />
              </label>
            )}
          </div>
        </div>
      })}
    </Panel>
  }

  function ApiKeys() {
    return <>
      <Panel title="Sample API keys">
        <p>These sample keys only demonstrate access settings. They cannot authenticate requests.</p>
        <Form label="Create sample key" submit={fields => {
          const id = crypto.randomUUID()
          const key = { id, name: text(fields, "name"), scopes: [text(fields, "scope") as seed.ApiScope], createdAt: new Date().toISOString(), prefix: "lk_demo_" + id.slice(0, 4) }
          setKeys(previous => [key, ...previous])
        }}>
          <Field name="name" label="Key name" />
          <Choices name="scope" label="Scope" options={seed.API_SCOPES.map(scope => [scope, scope])} />
        </Form>
      </Panel>
      <Panel title="Access">
        <For each={keys()}>{key => <div class="flex flex-wrap items-center justify-between gap-3">
          <div><p>{key.name}</p><p class="text-xs text-muted-foreground">{key.prefix} · {key.scopes.join(", ")}</p></div>
          <Button disabled={!!key.revokedAt} onClick={() => setKeys(previous => previous.map(entry =>
            entry.id === key.id ? { ...entry, revokedAt: new Date().toISOString() } : entry))}>{key.revokedAt ? "Revoked" : "Revoke"}</Button>
        </div>}</For>
      </Panel>
    </>
  }

  function ExportData() {
    const download = () => {
      const records = Object.fromEntries(kinds.filter(kind => can(pages[kind].permission)).map(kind => [kind, rows(kind)]))
      const url = URL.createObjectURL(new Blob([JSON.stringify(records, null, 2)], { type: "application/json" }))
      const link = document.createElement("a")
      link.href = url
      link.download = "larkspur-workspace.json"
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
    return <Panel title="Data export">
      <p>Download a snapshot of your sample workspace, including edits made in this tab.</p>
      <Button onClick={download}>Download JSON</Button>
    </Panel>
  }

  function Missing() {
    return <Panel title="Page not found"><Button onClick={() => go("/")}>Go to overview</Button></Panel>
  }

  function Workspace() {
    const url = path()
    if (url === "/" || url.startsWith("/dashboards/")) return <Dashboard />
    if (url === "/settings/security") return <Security />
    if (url === "/settings/notifications") return <NotificationSettings />
    if (url === "/settings/team" && can("team")) return <Records kind="users" />
    if (url === "/settings/data-export" && role().permissions.includes("export:read")) return <ExportData />
    if (url === "/settings/api-keys" && can("settings", true)) return <ApiKeys />
    if (url === "/settings/data-export" || url === "/settings/api-keys")
      return <Panel title="Access restricted"><Button onClick={() => go("/team/roles")}>Change preview role</Button></Panel>
    if (url === "/team/roles") return <Panel title="Roles & permissions">
      <p>Preview the workspace as a team member. Changes stay in this tab.</p>
      <div class="flex flex-wrap gap-2">{seed.roles.map(r => <Button variant={role().id === r.id ? "primary" : "default"} onClick={() => setRole(r)}>{r.name}</Button>)}</div>
      <h2 class="font-medium">{role().name}</h2><p>{role().description}</p>
      <ul class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">{role().permissions.map(p => <li>{p.replace(":", " · ")}</li>)}</ul>
    </Panel>
    if (url === "/pricing" || url === "/settings/billing" || url === "/checkout") return <div class="grid gap-4 md:grid-cols-3">{seed.plans.map(p =>
      <Panel title={p.name}><p class="text-2xl font-medium">{money(p.price)} / month</p><p>{p.description}</p>
        <Button disabled={!can("billing",true) || plan() === p.id} onClick={() => setPlan(p.id)}>{plan() === p.id ? "Current plan" : "Choose plan"}</Button>
      </Panel>)}</div>
    if (url === "/faq") return <Panel title="Frequently asked questions">{seed.faqs.map(f => <details class="border-b border-border pb-3"><summary>{f.question}</summary><p class="py-2">{f.answer}</p></details>)}</Panel>
    if (url === "/settings/connections") return <div class="grid gap-4 md:grid-cols-2">{integrations().map(app => <Panel title={app.name}>
      <p>{app.description}</p><Button disabled={!can("settings",true)} onClick={() => setIntegrations(all => all.map(a => a.id === app.id ? { ...a, connected: !a.connected } : a))}>{app.connected ? "Disconnect" : "Connect"}</Button>
    </Panel>)}</div>
    if (url === "/settings" || url === "/settings/profile") return <Panel title="Workspace settings">
      {can("settings",true) ? <Form submit={form => { setWorkspace(text(form,"workspace")); setAccount(a => ({ ...a, name: text(form,"name") })); go("/") }}>
        <Field label="Workspace" name="workspace" value={workspace()} /><Field label="Your name" name="name" value={account().name} />
      </Form> : <p>This role can’t edit the workspace.</p>}
    </Panel>
    if ((url === "/wizards/deal" || url === "/crm/deals/new") && can("crm",true)) return <CreateDeal />
    const kind = kinds.find(k => url === pages[k].to || url.startsWith(pages[k].to + "/"))
    if (!kind) return <Missing />
    if (!can(pages[kind].permission)) return <Panel title="Access restricted"><Button onClick={() => go("/team/roles")}>Change preview role</Button></Panel>
    const id = url.slice(pages[kind].to.length + 1)
    return id ? <Detail kind={kind} id={id} /> : <Collection kind={kind} />
  }

  return <>{authRoutes.includes(path()) ? <Account twoStep={profile().twoStep} router={router} email={account().email} password="larkspur-2026"
    signIn={(email, name) => setAccount(a => ({ ...a, name: name || a.name, email }))} /> :
    <Shell template="frontdesk" askEndpoint={props.askEndpoint} router={router} workspace={workspace()} user={account().name} nav={nav()} search={search}>
      {role().id !== "owner" && <Button onClick={() => setRole(seed.roles[0])}>Exit {role().name} preview</Button>}
      <For each={[path()]}>{() => <Workspace />}</For>
    </Shell>}</>
}

export default Frontdesk
