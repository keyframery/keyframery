"use client"

import { LayoutGrid, List, Pencil, UserMinus, UserPlus } from "lucide-react"
import * as React from "react"

import { DataTableContent as TableRows } from "@/components/primitives/data-table"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTableContent, DataTableEmpty, DataTableFilters, DataTableReset, DataTableSearch, type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable, DataTableFooter, DataTableToolbar } from "./table"
import { Input } from "@/components/ui/input"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"

import type { Member, Role, SecurityEvent } from "./data"
import { ErrorPage } from "./errors"
import { ago, count, date, when } from "./format"
import { translate, useLanguage } from "./i18n"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { canEditMember, canGrantRole, permissionAreas } from "./people-access"
import { countKey, usePeopleLabel, usePeopleT } from "./people-strings"
import { linkProps, type RouteDef, useRouter } from "./router"
import { can, useStore } from "./store"

const usersPath = "/team/users"
const statuses = { active: "Active", invited: "Invited", unverified: "Unverified" } as const satisfies Record<Member["status"], string>

function MemberStatus({ member }: { member: Member }) {
  const t = usePeopleT()
  return <Badge variant={member.status === "active" ? "success" : "secondary"}>{t(statuses[member.status])}</Badge>
}

type UserRow = Member & { roleName: string }

function UsersPage() {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const language = useLanguage()
  const cards = router.query.get("view") === "cards"
  const rows = state.team.map((member) => ({
    ...member,
    roleName: translate(language, state.roles.find((role) => role.id === member.role)?.name ?? "Role"),
  }))

  const columns: DataTableColumnDef<UserRow>[] = [
    {
      id: "name", header: t("User"), searchable: true, hideable: false,
      accessor: (row) => `${row.name} ${row.email}`,
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <PersonAvatar person={row} size="md" />
          <div className="flex min-w-0 flex-col items-start">
            <InlineLink to={`${usersPath}/${row.id}`} className="max-w-full [&>span]:truncate">{row.name}</InlineLink>
            <span className="max-w-full truncate text-xs text-muted-foreground" dir="ltr">{row.email}</span>
          </div>
        </div>
      ),
    },
    {
      id: "role", header: t("Role"), hideBelow: "sm",
      sortValue: (row) => row.roleName,
      filter: { title: t("Role"), options: state.roles.map((role) => ({ value: role.id, label: translate(language, role.name) })) },
      cell: (row) => <Badge variant="outline">{row.roleName}</Badge>,
    },
    {
      id: "department", header: t("Department"), searchable: true, hideBelow: "md",
      cell: (row) => <span className="text-muted-foreground">{row.department || "—"}</span>,
    },
    {
      id: "status", header: t("Status"),
      filter: { title: t("Status"), options: Object.entries(statuses).map(([value, label]) => ({ value, label: t(label) })) },
      cell: (row) => <MemberStatus member={row} />,
    },
    {
      id: "lastActive", header: t("Last active"), align: "end", hideBelow: "lg",
      cell: (row) => <span className="text-muted-foreground">{row.status === "invited" ? "—" : ago(row.lastActive, language)}</span>,
    },
  ]

  const view = (
    <SegmentedControl
      aria-label={t("User view")}
      value={cards ? "cards" : "table"}
      onValueChange={(value) => router.setQuery({ view: value === "cards" ? "cards" : null })}
      className="[--segmented-control-height:1.5rem]"
    >
      <SegmentedControlItem value="table" aria-label={t("Table view")}><List {...icon} /></SegmentedControlItem>
      <SegmentedControlItem value="cards" aria-label={t("Cards view")}><LayoutGrid {...icon} /></SegmentedControlItem>
    </SegmentedControl>
  )

  return (
    <div className={pageStack}>
      <PageHeader title={t("Users")} description={<bdi>{`${t(countKey(rows.length, "1 member", "{count} members"), { count: count(rows.length, readerLanguage) })} · ${t("{count} active in {workspace}", { count: rows.filter((row) => row.status === "active").length, workspace: state.settings.name })}`}</bdi>}
        actions={router.canOpen(`${usersPath}/new`) && (
          <Button variant="primary" render={<a {...linkProps(router, `${usersPath}/new`)} />}>
            <UserPlus {...icon} />{t("Create user")}
          </Button>
        )}
      />
      <DataTable<UserRow>
        label={t("Users")} data={rows} columns={columns} selectable={false}
        defaultPageSize={12} pageSizes={[12, 24, 48]}
        className="[--data-table-row-height:var(--fd-row-tall)]"
      >
        {cards ? (
          <div className="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
            <DataTableSearch placeholder={t("Search people…")} />
            <DataTableFilters />
            <DataTableReset />
            <div className="ms-auto">{view}</div>
          </div>
        ) : <DataTableToolbar searchPlaceholder={t("Search people…")}>{view}</DataTableToolbar>}
        {cards ? (
          <TableRows>
            {({ entries }) => entries.length ? (
              <div className="grid gap-[var(--fd-gap)] @min-[33rem]/data-table:grid-cols-2 @min-[52rem]/data-table:grid-cols-3">
                {entries.map(({ id, row }: { id: string; row: UserRow }) => <UserCard key={id} user={row} />)}
              </div>
            ) : <div className="rounded-[14px] border border-border"><DataTableEmpty title={t("No users match")} /></div>}
          </TableRows>
        ) : <DataTableContent emptyTitle={t("No users match")} emptyDescription={t("Try another name or clear the filters.")} />}
        <DataTableFooter label={t("users")} className="[&_[data-slot=pagination-roll]]:[direction:ltr]" />
      </DataTable>
    </div>
  )
}

function UserCard({ user }: { user: UserRow }) {
  return (
    <Card className="gap-3">
      <CardHeader className="flex min-w-0 items-center gap-3">
        <PersonAvatar person={user} size="lg" />
        <div className="min-w-0">
          <CardTitle render={<h2 />}><InlineLink to={`${usersPath}/${user.id}`} className="text-[15px]">{user.name}</InlineLink></CardTitle>
          <CardDescription className="truncate">{user.title || user.roleName}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <p className="truncate text-[13px] text-muted-foreground" dir="ltr" style={{ textAlign: "start" }}>{user.email}</p>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <Badge variant="outline">{user.roleName}</Badge>
        <MemberStatus member={user} />
      </CardFooter>
    </Card>
  )
}

const profileTabs = ["overview", "security", "activity", "permissions"] as const

function UserPage({ id }: { id: string }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const language = useLanguage()
  const label = usePeopleLabel()
  const [removing, setRemoving] = React.useState(false)
  const member = state.team.find((person) => person.id === id)
  if (!member) return <ErrorPage code="404" />
  const removable = can(state, "team:write") && canEditMember(state, member) && member.role !== "owner" && member.id !== state.session?.memberId
  const role = state.roles.find((entry) => entry.id === member.role)
  const selected = profileTabs.find((key) => key === router.query.get("tab")) ?? "overview"
  const account = state.session?.memberId === member.id || can(state, "team:write") ? state.accounts[member.id] : undefined
  const roleName = role && translate(language, role.name)
  const roleLink = role && <InlineLink to={`/team/roles/${role.id}`}>{roleName}</InlineLink>
  const description = [member.title, member.department].filter(Boolean).join(" · ") || member.email
  const activity: (SecurityEvent & { to?: string })[] = [
    ...state.feed.filter((entry) => entry.authorId === id && router.canOpen(`/team/feed/${entry.id}`)).map((entry) => ({
      id: entry.id, title: entry.title, detail: entry.body, at: entry.at, to: `/team/feed/${entry.id}`,
    })),
    ...state.activities.filter((entry) => entry.ownerId === id && router.canOpen(`/crm/activities/${entry.id}`)).map((entry) => ({
      id: entry.id, title: entry.title, detail: entry.body, at: entry.completedAt ?? entry.createdAt, to: `/crm/activities/${entry.id}`,
    })),
    ...(account?.securityLog ?? []),
  ].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <div className={pageStack}>
      <PageHeader
        title={member.name} description={description} lead={<PersonAvatar person={member} size="lg" />}
        badges={<MemberStatus member={member} />} back={{ to: usersPath, label: t("Users") }}
        actions={canEditMember(state, member) && (
          <>
            {removable && <Button onClick={() => setRemoving(true)}><UserMinus {...icon} />{t("Remove user")}</Button>}
            <Button render={<a {...linkProps(router, `${usersPath}/${id}/edit`)} />}>
              <Pencil {...icon} />{t("Edit user")}
            </Button>
          </>
        )}
      />
      <Tabs value={selected} onValueChange={(value) => typeof value === "string" && router.setQuery({ tab: value === "overview" ? null : value })}>
        <TabsList aria-label={t("User profile")} className="max-w-full overflow-x-auto">
          <TabsTab value="overview" className="px-2.5 sm:px-3">{t("Overview")}</TabsTab>
          <TabsTab value="security" className="px-2.5 sm:px-3">{t("Security")}</TabsTab>
          <TabsTab value="activity" className="px-2.5 sm:px-3">{t("Activity")}</TabsTab>
          <TabsTab value="permissions" className="px-2.5 sm:px-3">{t("Permissions")}</TabsTab>
        </TabsList>
        <TabsPanels>
          <TabsPanel value="overview">
            <div className="grid gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <ProfileSection title={t("Contact details")} items={[
                [t("Email"), <bdi key="email">{member.email}</bdi>],
                [t("Phone"), member.phone && <bdi key="phone">{member.phone}</bdi>],
                [t("Time zone"), member.timezone],
                [t("About"), member.bio],
              ]} />
              <ProfileSection title={t("Workspace access")} items={[
                [t("Role"), roleLink],
                [t("Department"), member.department],
                [t("Last active"), member.status !== "invited" && <bdi key="last-active">{when(member.lastActive, readerLanguage)}</bdi>],
              ]} />
            </div>
          </TabsPanel>
          <TabsPanel value="security">
            <div className="grid gap-[var(--fd-gap)] lg:grid-cols-2">
              <ProfileSection title={t("Account security")} items={[
                [t("Email verification"), member.emailVerifiedAt ? t("Verified {date}", { date: date(member.emailVerifiedAt, readerLanguage) }) : t("Pending verification")],
                [t("Two-step verification"), account ? account.twoStep ? t("Enabled") : t("Off") : undefined],
              ]} />
              {account && <ProfileSection title={t("Active sessions")} items={account.sessions.map((session) => [
                session.device, <span key={session.id}><bdi>{session.browser}</bdi> · <bdi>{session.current ? t("This session") : when(session.lastActive, readerLanguage)}</bdi></span>,
              ])} empty={t("No active sessions.")} />}
            </div>
          </TabsPanel>
          <TabsPanel value="activity">
            <Card className="max-w-3xl gap-3">
              <CardHeader><CardTitle render={<h2 />}>{t("Recent activity")}</CardTitle></CardHeader>
              <CardContent>
                {activity.length ? (
                  <ul className="divide-y divide-border/70">
                    {activity.map((event) => (
                      <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0 flex-1 basis-48">
                          {event.to ? <InlineLink to={event.to}>{event.title}</InlineLink> : <p className="text-[13px] font-medium">{event.title}</p>}
                          <p className="text-xs/5 text-muted-foreground">{event.detail}</p>
                        </div>
                        <bdi><time dateTime={event.at} className="text-xs text-muted-foreground">{when(event.at, readerLanguage)}</time></bdi>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-[13px] text-muted-foreground">{t("No activity to show for this user.")}</p>}
              </CardContent>
            </Card>
          </TabsPanel>
          <TabsPanel value="permissions">
            <Card className="max-w-3xl gap-3">
              <CardHeader>
                <CardTitle render={<h2 />}>{t("Permissions")}</CardTitle>
                <CardDescription>{role?.description ? <bdi>{label(role.description)}</bdi> : t("This user has no permissions.")}</CardDescription>
              </CardHeader>
              <CardContent>
                {roleLink && <p className="mb-3 text-[13px] text-muted-foreground">{t("Role")} · {roleLink}</p>}
                <ul className="grid gap-x-5 sm:grid-cols-2">
                  {permissionAreas.map(({ label: area, read, write }) => {
                    const reads = role?.permissions.includes(read)
                    const writes = !!write && role?.permissions.includes(write)
                    if (!reads && !writes) return null
                    return <li key={area} className="flex min-h-10 items-center justify-between gap-3 border-t border-border/70 py-1 text-[13px]">
                      {label(area)}<Badge variant="outline">{reads && writes ? t("View and manage") : writes ? t("Manage") : t("View")}</Badge>
                    </li>
                  })}
                </ul>
              </CardContent>
            </Card>
          </TabsPanel>
        </TabsPanels>
      </Tabs>
      {removable && <RemoveUserDialog member={member} open={removing} onOpenChange={setRemoving} />}
    </div>
  )
}

function RemoveUserDialog({ member, open, onOpenChange }: { member: Member; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { actions } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const [error, setError] = React.useState("")
  return (
    <AlertDialog open={open} onOpenChange={(next) => { setError(""); onOpenChange(next) }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Remove {name}?", { name: member.name })}</AlertDialogTitle>
          <AlertDialogDescription>{t("{name} loses access right away. Records they own or are assigned to move to you, and they leave every channel, conversation, event and file share.", { name: member.name })}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="mt-3 text-[13px] text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogClose>{t("Keep user")}</AlertDialogClose>
          <Button variant="destructive" data-agent-confirm={`Removes ${member.name} from the workspace and moves their records to you`} onClick={() => {
            try {
              actions.removeMember(member.id)
              router.navigate(usersPath)
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : t("The user could not be removed."))
            }
          }}>{t("Remove user")}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ProfileSection({ title, items, empty }: { title: string; items: [string, React.ReactNode][]; empty?: string }) {
  const t = usePeopleT()
  const present = items.filter(([, value]) => value)
  return (
    <Card className="gap-3">
      <CardHeader><CardTitle render={<h2 />}>{title}</CardTitle></CardHeader>
      <CardContent>
        {present.length ? <dl className="divide-y divide-border/70">
          {present.map(([label, value], i) => (
            <div key={`${label}-${i}`} className="grid gap-0.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8.25rem_minmax(0,1fr)] sm:gap-3">
              <dt className="text-xs/5 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 text-[13px]/5 wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl> : <p className="text-[13px] text-muted-foreground">{empty ?? t("No details available.")}</p>}
      </CardContent>
    </Card>
  )
}

type Form = Pick<Member, "name" | "email" | "title" | "role"> & { department: string; phone: string; bio: string }
const blankUser: Form = { name: "", email: "", title: "", role: "", department: "", phone: "", bio: "" }

function UserEditorRoute({ id }: { id: string }) {
  const { state } = useStore()
  const member = state.team.find((entry) => entry.id === id)
  if (!member) return <ErrorPage code="404" />
  if (!canEditMember(state, member)) return <ErrorPage code="403" />
  return <UserEditor member={member} key={id} />
}

function UserEditor({ member }: { member?: Member }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const language = useLanguage()
  const roles = state.roles.filter((role) => role.id !== "owner" && canGrantRole(state, role))
  const assigned = state.roles.find((role) => role.id === member?.role)
  const [values, setValues] = React.useState<Form>(() => member ? {
    name: member.name, email: member.email, title: member.title, role: member.role,
    department: member.department ?? "", phone: member.phone ?? "", bio: member.bio ?? "",
  } : { ...blankUser, role: roles.find((role) => role.id === "member")?.id ?? roles[0]?.id ?? "" })
  const [errors, setErrors] = React.useState<Partial<Record<keyof Form, string>>>({})
  const [failure, setFailure] = React.useState("")
  const back = member ? `${usersPath}/${member.id}` : usersPath
  const change = (field: keyof Form, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setFailure("")
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = values.name.trim()
    const email = values.email.trim().toLowerCase()
    const next: typeof errors = {}
    if (!name) next.name = t("Enter a full name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (state.team.some((user) => user.id !== member?.id && user.email === email)) next.email = t("This email already belongs to a user.")
    if (!member && !roles.some((role) => role.id === values.role)) next.role = t("Choose a role for this user.")
    setErrors(next)
    setFailure("")
    if (Object.keys(next).length) return

    const profile = { name, email, title: values.title.trim(), department: values.department.trim() || undefined }
    try {
      if (member) {
        actions.updateMember(member.id, { ...profile, phone: values.phone.trim() || undefined, bio: values.bio.trim() || undefined })
        router.navigate(back)
      } else {
        const created = actions.createMember({ ...profile, role: values.role })
        router.navigate(`${usersPath}/${created.id}`)
      }
    } catch (error) {
      setFailure(error instanceof Error ? error.message : t("The user could not be saved."))
    }
  }

  const roleLabel = (role: Role) => translate(language, role.name)
  const field = (key: keyof Form, label: string, props?: React.ComponentProps<typeof Input>) => (
    <LabelledField label={label} error={errors[key]}>
      <Input maxLength={120} {...props} value={values[key]} onChange={(event) => change(key, event.target.value)} />
    </LabelledField>
  )

  return (
    <div className={pageStack}>
      <PageHeader
        title={member ? t("Edit user") : t("Create user")}
        description={member ? member.name : t("Add a teammate to {workspace}.", { workspace: state.settings.name })}
        back={{ to: back, label: member ? member.name : t("Users") }}
      />
      <form noValidate onSubmit={submit} className="w-full max-w-3xl">
        <Card className="gap-4">
          <CardHeader><CardTitle render={<h2 />}>{t("User details")}</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {field("name", t("Full name"), { autoComplete: "off", "data-page-autofocus": "" } as React.ComponentProps<typeof Input>)}
            {field("email", t("Email"), { type: "email", maxLength: 254, dir: "ltr", className: "rtl:text-right", autoComplete: "off" })}
            {field("title", t("Job title"))}
            {field("department", t("Department"))}
            {!member && <LabelledField label={t("Role")} error={errors.role} className="sm:col-span-2">
              <Choice label={t("Role")} value={values.role || null} onChange={(value) => change("role", value)}
                options={roles.map((role) => ({ value: role.id, label: roleLabel(role) }))}
                placeholder={t("Choose a role")}
              />
            </LabelledField>}
            {member && (
              <>
                {field("phone", t("Phone"), { type: "tel", dir: "ltr", className: "rtl:text-right" })}
                {assigned && <div className="flex flex-col gap-1.5">
                  <p className="text-[13px] font-medium">{t("Role")}</p>
                  <InlineLink to={`/team/roles/${assigned.id}`} className="self-start">{roleLabel(assigned)}</InlineLink>
                </div>}
                <LabelledField label={t("About")} className="sm:col-span-2">
                  <Textarea value={values.bio} rows={3} maxLength={500} onChange={(event) => change("bio", event.target.value)} />
                </LabelledField>
              </>
            )}
            {failure && <p role="alert" className="text-[13px] text-destructive sm:col-span-2">{failure}</p>}
          </CardContent>
          <CardFooter className="flex justify-end gap-2 border-t border-border/70 pt-4">
            <Button render={<a {...linkProps(router, back)} />}>{t("Cancel")}</Button>
            <Button type="submit" variant="primary" data-agent-confirm={member ? `Saves the profile for ${member.name}` : `Creates an active user with the ${roles.find((role) => role.id === values.role)?.name ?? "selected"} role`}>
              {member ? t("Save changes") : t("Create user")}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}

export const usersRoutes: RouteDef[] = [
  { pattern: `${usersPath}/new`, title: "Create user", permission: "team:write", crumbs: () => [{ label: "Users", to: usersPath }, { label: "Create user" }], render: () => <UserEditor key="new" /> },
  { pattern: `${usersPath}/:id/edit`, title: "Edit user", permission: "team:write", crumbs: ({ params }) => [{ label: "Users", to: usersPath }, { label: "User", to: `${usersPath}/${params.id}` }, { label: "Edit user" }], render: ({ params }) => <UserEditorRoute id={params.id} /> },
  { pattern: usersPath, title: "Users", permission: "team:read", render: () => <UsersPage /> },
  { pattern: `${usersPath}/:id`, title: "User", permission: "team:read", crumbs: () => [{ label: "Users", to: usersPath }, { label: "User" }], render: ({ params }) => <UserPage id={params.id} /> },
]
