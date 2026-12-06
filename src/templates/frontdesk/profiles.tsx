"use client"

import { Building2, FolderKanban, Mail, Pencil, Search, ShieldCheck, Users } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/ui/stat"

import type { Member } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import { ErrorPage } from "./errors"
import { ago, count } from "./format"
import type { Message } from "./i18n"
import { useLanguage, useT } from "./i18n"
import { Choice, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, me, useStore } from "./store"
import { Fact, Facts, memberTitle, Quiet, Section, useDataText } from "./team-kit"
import { counted, fill } from "./team-strings"

export const userProfilePath = (id: string) => `/profiles/user/${encodeURIComponent(id)}`

export const profilesRoutes: RouteDef[] = [
  { pattern: "/profiles/user", title: "User profile", permission: "team:read", render: () => <UserProfilePage /> },
  {
    pattern: "/profiles/user/:id", title: "User profile", permission: "team:read",
    crumbs: () => [{ label: "Team profile", to: "/profiles/team" }, { label: "User profile" }],
    render: ({ params }) => <UserProfilePage key={params.id} id={params.id} />,
  },
  /* Your own organization is something every teammate can read; a CRM company needs CRM access. */
  { pattern: "/profiles/company", title: "Company profile", permission: "team:read", render: () => <WorkspaceProfilePage /> },
  {
    pattern: "/profiles/company/:id", title: "Company profile", permission: "crm:read",
    crumbs: () => [{ label: "Companies", to: "/crm/companies" }, { label: "Company profile" }],
    render: ({ params }) => <CompanyProfilePage key={params.id} id={params.id} />,
  },
  { pattern: "/profiles/team", title: "Team profile", permission: "team:read", render: () => <TeamProfilePage /> },
]

const roleBadge = (role: string) => role === "owner" || role === "admin" ? "default" as const : "secondary" as const
const taskStatusName: Record<string, Message> = { backlog: "Backlog", todo: "To do", "in-progress": "In progress", review: "In review", done: "Done" }
const projectStatusName: Record<string, Message> = { planning: "Planning", active: "Active", "on-hold": "On hold", complete: "Complete" }

/* ------------------------------------------------------------------ a person */

function UserProfilePage({ id }: { id?: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const language = useLanguage()
  const format = useDashboardFormat()
  const self = me(state)
  const member = id ? state.team.find((row) => row.id === id) : self
  if (!member) return <ErrorPage code="404" />

  const own = member.id === self?.id
  const role = state.roles.find((row) => row.id === member.role)
  /* Each section shows only what the viewer's role may read elsewhere in the admin. */
  const sees = { tasks: can(state, "tasks:read"), projects: can(state, "projects:read"), blog: can(state, "blog:read") }
  const tasks = state.tasks.filter((task) => task.assigneeIds.includes(member.id) && task.status !== "done")
    .sort((a, b) => (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9")).slice(0, 6)
  const done = state.tasks.filter((task) => task.assigneeIds.includes(member.id) && task.status === "done").length
  const projects = state.projects.filter((project) => project.leadId === member.id || project.memberIds.includes(member.id))
  const posts = [
    ...state.feed.filter((entry) => entry.authorId === member.id).map((entry) => ({ id: entry.id, title: entry.title, at: entry.at, to: `/team/feed/${encodeURIComponent(entry.id)}`, kind: "Feed" as Message })),
    ...state.posts.filter((post) => sees.blog && post.authorId === member.id && post.status === "published").map((post) => ({ id: post.id, title: post.title, at: post.publishedAt ?? post.updatedAt, to: `/team/blog/${encodeURIComponent(post.id)}`, kind: "Blog" as Message })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
  const colleagues = state.team.filter((row) => row.department === member.department && row.id !== member.id).slice(0, 6)

  return (
    <div className={pageStack}>
      <PageHeader
        back={id ? { to: "/profiles/team", label: t("Team profile") } : undefined}
        lead={<PersonAvatar person={member} size="lg" />}
        title={member.name}
        badges={<>
          {role && <Badge variant={roleBadge(role.id)}>{dt(role.name)}</Badge>}
          {member.status !== "active" && <Badge variant="outline">{t(member.status === "invited" ? "Invited" : "Unverified")}</Badge>}
        </>}
        description={<>{memberTitle(member, language)}{member.department && <> · {dt(member.department)}</>}</>}
        actions={<>
          <Button render={<a href={`mailto:${member.email}`} />}><Mail {...icon} />{t("Email")}</Button>
          {own && router.canOpen("/settings/profile") && <Button render={<a {...linkProps(router, "/settings/profile")} />}><Pencil {...icon} />{t("Edit profile")}</Button>}
          {!own && can(state, "team:write") && router.canOpen(`/team/users/${member.id}`) && (
            <Button render={<a {...linkProps(router, `/team/users/${encodeURIComponent(member.id)}`)} />}><ShieldCheck {...icon} />{t("Manage access")}</Button>
          )}
        </>}
      />

      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("About")}>
            {member.bio ? <p className="max-w-[68ch] text-[14px] leading-relaxed text-pretty" dir="auto">{member.bio}</p>
              : <Quiet>{own ? t("Add a short bio in your profile settings so teammates know what you work on.") : fill(t("{name} hasn’t written a bio yet."), { name: member.name.split(" ")[0] })}</Quiet>}
          </Section>
          {sees.tasks && <Section title={t("Open work")} description={fill(t("{open} open · {done} done"), { open: format.number(state.tasks.filter((task) => task.assigneeIds.includes(member.id) && task.status !== "done").length), done: format.number(done) })}>
            {tasks.length ? (
              <ul className="flex flex-col divide-y divide-border">
                {tasks.map((task) => (
                  <li key={task.id} className="flex min-w-0 items-center gap-3 py-2.5 text-[13px] first:pt-0 last:pb-0">
                    <InlineLink to={`/tasks?task=${encodeURIComponent(task.id)}`} className="min-w-0 flex-1 truncate text-start font-medium">{task.title}</InlineLink>
                    <Badge variant="outline" className="shrink-0">{t(taskStatusName[task.status])}</Badge>
                    <span className="w-24 shrink-0 text-end text-muted-foreground tabular-nums max-sm:hidden">{task.dueAt ? <bdi>{format.day(task.dueAt)}</bdi> : "—"}</span>
                  </li>
                ))}
              </ul>
            ) : <Quiet>{t("Nothing open right now.")}</Quiet>}
          </Section>}
          <Section title={t("Recent posts")}>
            {posts.length ? (
              <ul className="flex flex-col gap-3">
                {posts.map((post) => (
                  <li key={post.id} className="flex min-w-0 items-baseline gap-3 text-[13px]">
                    <InlineLink to={post.to} className="min-w-0 flex-1 truncate text-start">{post.title}</InlineLink>
                    <span className="shrink-0 text-muted-foreground">{t(post.kind)} · <bdi>{ago(post.at, language)}</bdi></span>
                  </li>
                ))}
              </ul>
            ) : <Quiet>{t("No posts yet.")}</Quiet>}
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("Contact")}>
            <Facts>
              <Fact label={t("Email")}><a className="block truncate underline-offset-4 hover:underline" title={member.email} href={`mailto:${member.email}`}><bdi>{member.email}</bdi></a></Fact>
              {member.phone && <Fact label={t("Phone")}><a className="underline-offset-4 hover:underline" href={`tel:${member.phone}`}><bdi dir="ltr">{member.phone}</bdi></a></Fact>}
              {member.timezone && <Fact label={t("Timezone")}><bdi>{member.timezone}</bdi></Fact>}
              <Fact label={t("Last active")}><bdi>{ago(member.lastActive, language)}</bdi></Fact>
            </Facts>
          </Section>
          {sees.projects && <Section title={t("Projects")}>
            {projects.length ? (
              <ul className="flex flex-col gap-2.5">
                {projects.map((project) => (
                  <li key={project.id} className="flex min-w-0 items-center gap-2.5 text-[13px]">
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: project.color }} />
                    <InlineLink to={`/projects/${encodeURIComponent(project.id)}`} className="min-w-0 flex-1 truncate text-start">{project.name}</InlineLink>
                    <span className="shrink-0 text-muted-foreground">{project.leadId === member.id ? t("Lead") : t(projectStatusName[project.status])}</span>
                  </li>
                ))}
              </ul>
            ) : <Quiet>{t("Not on a project yet.")}</Quiet>}
          </Section>}
          {member.department && (
            <Section title={fill(t("Also in {department}"), { department: dt(member.department) })}>
              {colleagues.length ? (
                <ul className="flex flex-col gap-2.5">
                  {colleagues.map((row) => (
                    <li key={row.id} className="flex min-w-0 items-center gap-2.5 text-[13px]">
                      <PersonAvatar person={row} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <InlineLink to={userProfilePath(row.id)} className="truncate text-start">{row.name}</InlineLink>
                        <span className="truncate text-[12px] text-muted-foreground">{dt(row.title)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : <Quiet>{t("No one else in this department yet.")}</Quiet>}
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ your organization */

function departmentsOf(team: Member[]) {
  const groups = new Map<string, Member[]>()
  for (const member of team) {
    const key = member.department ?? "Other"
    groups.set(key, [...(groups.get(key) ?? []), member])
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
}

function WorkspaceProfilePage() {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const format = useDashboardFormat()
  const { settings } = state
  const workspace = state.workspaces.find((row) => row.id === state.workspace) ?? state.workspaces[0]
  const plan = state.plans.find((row) => row.id === state.workspacePlanId)
  const departments = departmentsOf(state.team)
  const owner = state.team.find((member) => member.role === "owner")
  const activeProjects = state.projects.filter((project) => project.status === "active").length
  const connected = state.integrations.filter((integration) => integration.connected)
  const address = [settings.address.line1, settings.address.city, settings.address.region, settings.address.postcode, settings.address.country].filter(Boolean).join(", ")

  /* Legal and contact details and connected accounts are settings; project figures are projects. */
  const sees = { settings: can(state, "settings:read"), projects: can(state, "projects:read") }
  const stats = [
    { label: t("People"), value: state.team.length, Icon: Users, detail: plan ? fill(t("{count} of {seats} seats used"), { count: format.number(state.team.length), seats: format.number(plan.seats) }) : "" },
    { label: t("Departments"), value: departments.length, Icon: Building2, detail: fill(t("Largest: {name}"), { name: dt(departments[0][0]) }) },
    ...(sees.projects ? [{ label: t("Active projects"), value: activeProjects, Icon: FolderKanban, detail: counted(t, state.projects.length, "{count} project in total", "{count} projects in total") }] : []),
  ]

  return (
    <div className={pageStack}>
      <PageHeader
        lead={<span aria-hidden className="grid size-10 place-items-center rounded-[10px] bg-[var(--chart-1)] text-[16px] font-semibold text-white">{workspace.shortcut}</span>}
        title={settings.name}
        badges={plan && <Badge variant="secondary">{fill(t("{plan} plan"), { plan: plan.name })}</Badge>}
        description={workspace.description}
        actions={can(state, "settings:write") && router.canOpen("/settings") && (
          <Button render={<a {...linkProps(router, "/settings")} />}><Pencil {...icon} />{t("Edit details")}</Button>
        )}
      />
      <StatGroup aria-label={t("The organization in figures")} gridClassName={sees.projects ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"} style={{ "--stat-group-columns": stats.length } as React.CSSProperties}>
        {stats.map(({ label, value, Icon, detail }) => (
          <Stat key={label} label={label} value={value} formatValue={format.number} className="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
            <StatLabel />
            <StatIcon className="hidden sm:grid"><Icon aria-hidden /></StatIcon>
            <StatValue className="text-[24px] sm:text-[28px]">{(point) => <bdi dir="ltr"><Roll text={point.text} /></bdi>}</StatValue>
            <StatComparison className="whitespace-normal">{detail}</StatComparison>
          </Stat>
        ))}
      </StatGroup>
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <Section title={t("Teams")} description={t("Who works where. Open a team to see everyone in it.")}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {departments.map(([name, members]) => (
              <li key={name}>
                <a {...linkProps(router, `/profiles/team?department=${encodeURIComponent(name)}`)} className="flex h-full min-w-0 flex-col gap-3 rounded-[12px] p-3.5 shadow-[0_0_0_1px_var(--border)] transition-shadow hover:shadow-[0_0_0_1px_var(--ring)]">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{dt(name)}</span>
                    <span className="text-[12px] text-muted-foreground">{counted(t, members.length, "{count} person", "{count} people")}</span>
                  </span>
                  <span className="flex flex-wrap gap-1" aria-hidden>
                    {members.slice(0, 6).map((member) => <PersonAvatar key={member.id} person={member} />)}
                    {members.length > 6 && <span className="grid h-6 place-items-center rounded-full bg-muted px-1.5 text-[11px] font-medium">+{members.length - 6}</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("Details")}>
            <Facts>
              {sees.settings && <>
                <Fact label={t("Legal name")}>{settings.legalName}</Fact>
                <Fact label={t("Email")}><a className="underline-offset-4 hover:underline" href={`mailto:${settings.email}`}><bdi>{settings.email}</bdi></a></Fact>
                <Fact label={t("Address")}><bdi>{address}</bdi></Fact>
              </>}
              <Fact label={t("Timezone")}><bdi>{settings.timezone}</bdi></Fact>
              {owner && <Fact label={t("Owner")}><InlineLink to={userProfilePath(owner.id)}>{owner.name}</InlineLink></Fact>}
              <Fact label={t("Since")}><bdi>{format.date(workspace.createdAt)}</bdi></Fact>
            </Facts>
          </Section>
          {sees.settings && <Section title={t("Connected tools")}>
            {connected.length ? (
              <ul className="flex flex-col gap-2 text-[13px]">
                {connected.map((integration) => (
                  <li key={integration.id} className="flex min-w-0 items-center justify-between gap-2">
                    <span className="font-medium">{integration.name}</span>
                    <span className="truncate text-muted-foreground"><bdi>{integration.account}</bdi></span>
                  </li>
                ))}
              </ul>
            ) : <Quiet>{t("No tools connected yet.")}</Quiet>}
          </Section>}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ a CRM company */

function CompanyProfilePage({ id }: { id: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const format = useDashboardFormat()
  const company = state.companies.find((row) => row.id === id)
  if (!company) return <ErrorPage code="404" />

  const owner = state.team.find((member) => member.id === company.ownerId)
  const contacts = state.contacts.filter((contact) => contact.companyId === company.id)
  const deals = state.deals.filter((deal) => deal.companyId === company.id)
  const stageOf = (stageId: string) => state.dealStages.find((stage) => stage.id === stageId)
  const open = deals.filter((deal) => stageOf(deal.stageId)?.kind === "open")
  const won = deals.filter((deal) => stageOf(deal.stageId)?.kind === "won")
  const address = [company.address.line1, company.address.city, company.address.region, company.address.postcode, company.address.country].filter(Boolean).join(", ")
  const statusName: Record<typeof company.status, Message> = { prospect: "Prospect", customer: "Customer", former: "Former customer" }

  return (
    <div className={pageStack}>
      <PageHeader
        back={{ to: "/crm/companies", label: t("Companies") }}
        lead={<span aria-hidden className="grid size-10 place-items-center rounded-[10px] bg-muted text-[15px] font-semibold">{company.name.slice(0, 1)}</span>}
        title={company.name}
        badges={<Badge variant={company.status === "customer" ? "success" : company.status === "prospect" ? "outline" : "secondary"}>{t(statusName[company.status])}</Badge>}
        description={<>{dt(company.industry)} · <bdi>{company.address.city}</bdi></>}
        actions={router.canOpen(`/crm/companies/${company.id}`) && (
          <Button render={<a {...linkProps(router, `/crm/companies/${encodeURIComponent(company.id)}`)} />}>{t("Open in CRM")}</Button>
        )}
      />
      <StatGroup aria-label={t("The company in figures")} gridClassName="grid-cols-1 sm:grid-cols-3">
        {[
          { label: t("Open pipeline"), value: open.reduce((n, deal) => n + deal.value, 0) / 100, money: true, detail: counted(t, open.length, "{count} open deal", "{count} open deals") },
          { label: t("Won"), value: won.reduce((n, deal) => n + deal.value, 0) / 100, money: true, detail: counted(t, won.length, "{count} deal won", "{count} deals won") },
          { label: t("Contacts"), value: contacts.length, money: false, detail: counted(t, company.size, "{count} employee", "{count} employees") },
        ].map(({ label, value, money, detail }) => (
          <Stat key={label} label={label} value={value} formatValue={money ? (n: number) => format.money(n * 100) : format.number} className="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
            <StatLabel />
            <StatValue className="text-[24px] sm:text-[28px]">{(point) => <bdi dir="ltr"><Roll text={point.text} /></bdi>}</StatValue>
            <StatComparison className="whitespace-normal">{detail}</StatComparison>
          </Stat>
        ))}
      </StatGroup>
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("About")}><p className="max-w-[68ch] text-[14px] leading-relaxed text-pretty" dir="auto">{company.description}</p></Section>
          <Section title={t("People")}>
            {contacts.length ? (
              <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {contacts.map((contact) => (
                  <li key={contact.id} className="flex min-w-0 items-center gap-2.5 text-[13px]">
                    <PersonAvatar person={contact} />
                    <span className="flex min-w-0 flex-col">
                      <InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`} className="truncate text-start">{contact.name}</InlineLink>
                      <span className="truncate text-[12px] text-muted-foreground">{dt(contact.title)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <Quiet>{t("No contacts at this company yet.")}</Quiet>}
          </Section>
          <Section title={t("Deals")}>
            {deals.length ? (
              <ul className="flex flex-col divide-y divide-border">
                {deals.map((deal) => {
                  const stage = stageOf(deal.stageId)
                  return (
                    <li key={deal.id} className="flex min-w-0 items-center gap-3 py-2.5 text-[13px] first:pt-0 last:pb-0">
                      <InlineLink to={`/crm/deals/${encodeURIComponent(deal.id)}`} className="min-w-0 flex-1 truncate text-start">{deal.name}</InlineLink>
                      {stage && <Badge variant="outline" className="shrink-0"><span aria-hidden className="size-1.5 rounded-full" style={{ background: stage.color }} />{dt(stage.name)}</Badge>}
                      <span className="w-24 shrink-0 text-end font-medium tabular-nums"><bdi>{format.money(deal.value)}</bdi></span>
                    </li>
                  )
                })}
              </ul>
            ) : <Quiet>{t("No deals with this company yet.")}</Quiet>}
          </Section>
        </div>
        <Section title={t("Details")}>
          <Facts>
            <Fact label={t("Website")}><a className="underline-offset-4 hover:underline" href={`https://${company.domain}`} rel="noreferrer" target="_blank"><bdi>{company.domain}</bdi></a></Fact>
            <Fact label={t("Industry")}>{dt(company.industry)}</Fact>
            <Fact label={t("Size")}>{counted(t, company.size, "{count} employee", "{count} employees")}</Fact>
            <Fact label={t("Owner")}>{owner ? <InlineLink to={userProfilePath(owner.id)}>{owner.name}</InlineLink> : "—"}</Fact>
            <Fact label={t("Address")}><bdi>{address}</bdi></Fact>
            <Fact label={t("Added")}><bdi>{format.date(company.createdAt)}</bdi></Fact>
          </Facts>
        </Section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ the whole team */

function TeamProfilePage() {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const language = useLanguage()
  const idBase = React.useId()
  const query = router.query.get("q") ?? ""
  const [search, setSearch] = React.useState(query)
  const department = router.query.get("department") ?? "all"
  const departments = departmentsOf(state.team)
  const needle = search.trim().toLowerCase()
  const matches = (member: Member) => !needle || [member.name, member.title, memberTitle(member, language), member.email, member.department ?? "", member.department ? dt(member.department) : ""].some((value) => value.toLowerCase().includes(needle))
  const groups = departments
    .filter(([name]) => department === "all" || name === department)
    .map(([name, members]) => [name, members.filter(matches)] as const)
    .filter(([, members]) => members.length)
  const shown = groups.reduce((n, [, members]) => n + members.length, 0)

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Team profile")}
        description={fill(t("{people} across {departments}."), { people: counted(t, state.team.length, "{count} person", "{count} people"), departments: counted(t, departments.length, "{count} department", "{count} departments") })}
        actions={can(state, "team:write") && router.canOpen("/team/users/new") && (
          <Button variant="primary" render={<a {...linkProps(router, "/team/users/new")} />}>{t("Invite people")}</Button>
        )}
      />
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search {...icon} className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search" aria-label={t("Search people")} placeholder={t("Search people")} value={search} className="ps-8"
            onChange={(event) => { setSearch(event.target.value); router.setQuery({ q: event.target.value || null }, { replace: true }) }}
          />
        </div>
        <div className="w-full sm:w-52">
          <Choice
            label={t("Department")} value={department}
            onChange={(value) => router.setQuery({ department: value === "all" ? null : value }, { replace: false })}
            options={[{ value: "all", label: t("All departments") }, ...departments.map(([name]) => ({ value: name, label: dt(name) }))]}
          />
        </div>
        <span className="text-[13px] text-muted-foreground sm:ms-auto">{counted(t, shown, "{count} person", "{count} people")}</span>
      </div>
      {groups.length ? groups.map(([name, members], index) => (
        <section key={name} aria-labelledby={`${idBase}-dept-${index}`} className="flex flex-col gap-3">
          <h2 id={`${idBase}-dept-${index}`} className="flex items-baseline gap-2 text-[15px] font-semibold">
            {dt(name)}<span className="text-[13px] font-normal text-muted-foreground tabular-nums">{count(members.length, t.language)}</span>
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {members.map((member) => (
              <li key={member.id}>
                <a
                  {...linkProps(router, userProfilePath(member.id))}
                  className="flex h-full min-w-0 items-center gap-3 rounded-[12px] bg-card p-3.5 shadow-[0_0_0_1px_var(--border)] transition-shadow hover:shadow-[0_0_0_1px_var(--ring)] focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <PersonAvatar person={member} size="md" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[13px] font-semibold">{member.name}</span>
                    <span className="truncate text-[12px] text-muted-foreground">{memberTitle(member, language)}</span>
                  </span>
                  {member.status === "invited" && <Badge variant="outline" className="shrink-0">{t("Invited")}</Badge>}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )) : (
        <Card><CardContent className="py-10 text-center"><Quiet>{t("No one matches that search.")}</Quiet></CardContent></Card>
      )}
    </div>
  )
}
