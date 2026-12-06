"use client"

import { Download, Upload } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FileInput, FileInputTrigger } from "@/components/ui/file-input"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { AppearanceSections } from "./appearance"
import { isEmail } from "./auth-service"
import type { Member, NotificationEvent } from "./data"
import { useT } from "./i18n"
import { Choice, icon, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter } from "./router"
import { ApiKeysSettings, ConnectionsSettings } from "./settings-access"
import { BillingSettings } from "./settings-billing"
import { FormCard } from "./settings-kit"
import { SecuritySettings } from "./settings-security"
import { TeamSettings } from "./settings-team"
import { can, me, toaster, useStore } from "./store"

const sections = [
  { id: "profile", label: "Profile", description: "Your photo and contact details.", Component: ProfileSettings },
  { id: "security", label: "Security", description: "Password, two-step sign-in and active sessions.", Component: SecuritySettings },
  { id: "billing", label: "Billing & plans", description: "Your plan, payment methods and billing history.", Component: BillingSettings },
  { id: "notifications", label: "Notifications", description: "Choose which updates you receive and where they go.", Component: NotificationSettings },
  { id: "connections", label: "Connections", description: "Connect Larkspur with the tools your team uses.", Component: ConnectionsSettings },
  { id: "api-keys", label: "API keys", description: "Manage access for scripts and integrations.", Component: ApiKeysSettings },
  { id: "appearance", label: "Appearance", description: "Theme, layout, language and motion.", Component: AppearanceSettings },
  { id: "team", label: "Team & members", description: "Invite teammates and manage workspace access.", Component: TeamSettings },
  { id: "data-export", label: "Data export", description: "Download a copy of your workspace records.", Component: DataExportSettings },
] as const

export function SettingsPage({ section }: { section: string }) {
  const router = useRouter()
  const { state } = useStore()
  const t = useT()
  const current = sections.find((item) => item.id === section) ?? sections[0]
  const currentTab = React.useRef<HTMLAnchorElement>(null)
  React.useEffect(() => {
    const link = currentTab.current
    if (link?.offsetWidth) link.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [current.id])
  return (
    <div className={pageStack}>
      <PageHeader title={t("Settings")} description={t(current.description)} />
      <nav aria-label={t("Settings sections")} className={cn("-mx-1 flex gap-1 overflow-x-auto px-1 pb-1", state.appearance.layout === "vertical" && "lg:hidden")}>
        {sections.filter(({ id }) => router.canOpen(`/settings/${id}`)).map((item) => {
          const active = item === current
          return (
            <Button
              key={item.id}
              variant="ghost"
              aria-current={active ? "page" : undefined}
              className={cn("shrink-0", active && "bg-accent text-accent-foreground")}
              render={<a ref={active ? currentTab : undefined} {...linkProps(router, `/settings/${item.id}`)} />}
            >
              {t(item.label)}
            </Button>
          )
        })}
      </nav>
      <div className="flex min-w-0 flex-col gap-[var(--fd-gap,1rem)]">
        <current.Component key={current.id} />
      </div>
    </div>
  )
}

const TIMEZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Dublin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore"]
  .map((value) => ({ value, label: value.split("/")[1].replaceAll("_", " ") }))

const profileFrom = (person: Member, timezone: string) => ({
  name: person.name, email: person.email, title: person.title, phone: person.phone ?? "", bio: person.bio ?? "", timezone: person.timezone ?? timezone,
})

function ProfileSettings() {
  const { state } = useStore()
  const person = me(state)
  return person ? <ProfileForm key={person.id} person={person} /> : null
}

function ProfileForm({ person }: { person: Member }) {
  const { state, actions } = useStore()
  const t = useT()
  type Draft = ReturnType<typeof profileFrom>
  const profile = profileFrom(person, state.settings.timezone)
  const [draft, setDraft] = React.useState(profile)
  const [errors, setErrors] = React.useState<Partial<Record<keyof Draft, string>>>({})
  const [photoError, setPhotoError] = React.useState("")
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some((key) => draft[key] !== profile[key])
  function update(key: keyof Draft, value: string) {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: "" }))
  }
  function save() {
    const clean = { ...draft, name: draft.name.trim(), email: draft.email.trim().toLowerCase(), title: draft.title.trim(), phone: draft.phone.trim(), bio: draft.bio.trim() }
    const next: typeof errors = {}
    if (!clean.name) next.name = t("Enter your name.")
    if (!isEmail(clean.email)) next.email = t("Enter a valid email address.")
    else if (state.team.some((member) => member.id !== person.id && member.email.toLowerCase() === clean.email)) next.email = t("A teammate already uses that address.")
    setErrors(next)
    if (Object.keys(next).length) return
    actions.updateProfile(clean)
    setDraft(clean)
  }
  return (
    <FormCard
      title={t("Profile")}
      description={t("Shown to teammates across Larkspur.")}
      dirty={dirty}
      confirm={`Saves the profile for ${person.name}`}
      onSave={save}
      onReset={() => { setDraft(profile); setErrors({}) }}
    >
      <div className="flex flex-wrap items-center gap-4">
        <PersonAvatar person={person} size="lg" />
        <div className="flex flex-col items-start gap-1.5">
          <FileInput
            accept={["image/jpeg", "image/png", "image/webp"]}
            maxSize={5_000_000}
            value={[]}
            data-agent-confirm={`Replaces the profile photo for ${person.name}`}
            onReject={() => setPhotoError(t("Choose a JPEG, PNG or WebP under 5 MB."))}
            onValueChange={(files) => {
              const [file] = files
              if (!file) return
              setPhotoError("")
              const next = URL.createObjectURL(file)
              actions.updateProfile({ avatar: next })
              if (person.avatar?.startsWith("blob:")) URL.revokeObjectURL(person.avatar)
            }}
          >
            <FileInputTrigger data-agent-confirm={`Replaces the profile photo for ${person.name}`}><Upload {...icon} />{t("Change photo")}</FileInputTrigger>
          </FileInput>
          {photoError && <span className="text-xs text-destructive" role="alert">{photoError}</span>}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <LabelledField label={t("Name")} error={errors.name}>
          <Input dir="auto" autoComplete="name" value={draft.name} maxLength={100} onChange={(event) => update("name", event.target.value)} />
        </LabelledField>
        <LabelledField label={t("Email")} error={errors.email}>
          <Input dir="ltr" type="email" autoComplete="email" value={draft.email} maxLength={254} onChange={(event) => update("email", event.target.value)} />
        </LabelledField>
        <LabelledField label={t("Job title")}>
          <Input dir="auto" autoComplete="organization-title" value={draft.title} maxLength={100} onChange={(event) => update("title", event.target.value)} />
        </LabelledField>
        <LabelledField label={t("Phone")}>
          <Input dir="ltr" type="tel" autoComplete="tel" value={draft.phone} maxLength={40} onChange={(event) => update("phone", event.target.value)} />
        </LabelledField>
        <LabelledField label={t("Time zone")}>
          <Choice label={t("Time zone")} value={draft.timezone} options={TIMEZONES.some(({ value }) => value === draft.timezone) ? TIMEZONES : [...TIMEZONES, { value: draft.timezone, label: draft.timezone }]} onChange={(value) => update("timezone", value)} />
        </LabelledField>
        <LabelledField label={t("Bio")} className="sm:col-span-2">
          <Textarea dir="auto" value={draft.bio} maxLength={300} rows={3} onChange={(event) => update("bio", event.target.value)} className="resize-y" />
        </LabelledField>
      </div>
    </FormCard>
  )
}

const notificationRows = [
  { id: "activity", title: "Workspace activity", description: "Assignments, mentions and replies." },
  { id: "billing", title: "Billing activity", description: "Invoices, payments and plan changes." },
  { id: "product", title: "Product updates", description: "Release notes and maintenance notices." },
  { id: "weekly", title: "Weekly digest", description: "A summary of workspace activity." },
] as const satisfies ReadonlyArray<{ id: NotificationEvent; title: string; description: string }>

function NotificationSettings() {
  const { state, actions } = useStore()
  const t = useT()
  const channels = [["inApp", "In app"], ["email", "Email"]] as const
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle>{t("Notification preferences")}</CardTitle>
        <CardDescription>{t("Changes save as you make them.")}</CardDescription>
      </CardHeader>
      <CardContent className="px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
        <Table aria-label={t("Notification preferences")} className="w-full whitespace-normal">
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">{t("Event")}</TableHead>
              {channels.map(([id, label]) => <TableHead key={id} className="w-16 px-1 text-center sm:w-28">{t(label)}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {notificationRows.map(({ id, title, description }) => (
              <TableRow key={id}>
                <TableCell className="py-3 whitespace-normal">
                  <span className="block font-medium">{t(title)}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{t(description)}</span>
                </TableCell>
                {channels.map(([channel, label]) => (
                  <TableCell key={channel} className="px-1 text-center">
                    <Switch
                      aria-label={`${t(title)} · ${t(label)}`}
                      checked={state.account.notifications[id][channel]}
                      data-agent-confirm={`Changes ${label.toLowerCase()} notifications for ${title.toLowerCase()}`}
                      onCheckedChange={(checked) => actions.setNotificationPreference(id, channel, checked)}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function AppearanceSettings() {
  const sectionsClass = "[&>*:first-child]:pt-0 [&>*:last-child]:pb-0"
  return (
    <div className="grid gap-[var(--fd-gap,1rem)] xl:grid-cols-2 xl:items-start">
      <Card><CardContent><AppearanceSections group="look" className={sectionsClass} /></CardContent></Card>
      <Card><CardContent><AppearanceSections group="motion" className={sectionsClass} /></CardContent></Card>
    </div>
  )
}

function DataExportSettings() {
  const { state } = useStore()
  const t = useT()
  const includeSettings = can(state, "settings:read")
  const includeTeam = can(state, "team:read")
  const includeCrm = can(state, "crm:read")
  const includeProjects = can(state, "projects:read")
  const includeTasks = can(state, "tasks:read")
  const includeBilling = can(state, "billing:read")
  const permitted = can(state, "export:read") && (
    includeSettings || includeTeam || includeCrm || includeProjects || includeTasks || includeBilling
  )
  function exportData() {
    if (!permitted) return
    const { settings, team, roles, companies, contacts, deals, leads, activities, projects, boards, tasks, plans, subscriptions, invoices } = state
    const data = {
      ...(includeSettings ? { workspace: settings } : {}),
      ...(includeTeam ? { team: team.map(({ avatar: _avatar, ...member }) => member), roles } : {}),
      ...(includeCrm ? { crm: { companies, contacts, deals, leads, activities } } : {}),
      ...(includeProjects ? { projects } : {}),
      ...(includeTasks ? { boards, tasks } : {}),
      ...(includeBilling ? { billing: { plans, subscriptions, invoices } } : {}),
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "larkspur-workspace.json"
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toaster.success(t("Workspace export downloaded"))
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Workspace data")}</CardTitle>
        <CardDescription>{t("Download workspace records available to your role as JSON.")}</CardDescription>
        <CardAction>
          <Button variant="primary" disabled={!permitted} onClick={exportData} data-agent-confirm="Exports Larkspur workspace data">
            <Download {...icon} />{t("Export JSON")}
          </Button>
        </CardAction>
      </CardHeader>
      {!permitted && <CardContent className="text-muted-foreground">{t("Your role cannot export workspace data.")}</CardContent>}
    </Card>
  )
}
