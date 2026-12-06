"use client"

import { CalendarDays, Check, Download, Plus, Trash2 } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger,
} from "@/components/ui/file-input"
import { Input } from "@/components/ui/input"
import { Radio, RadioGroup } from "@/components/ui/radio"
import { Stepper, StepperPanel } from "@/components/ui/stepper"
import { cn } from "@/lib/utils"

import { isEmail } from "./auth-service"
import type { Contact, RoleId } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import { translate, useLanguage, useT, type Message } from "./i18n"
import { Choice, downloadText, icon, LabelledField, PageHeader, pageStack } from "./kit"
import { linkProps, useRouter } from "./router"
import { readMemberCsv } from "./settings-csv"
import { StepperList } from "./stepper-list"
import { can, me, storageUsed, toaster, useStore, type State } from "./store"
import { useDataText } from "./team-kit"
import { count } from "./format"
import { counted, fill } from "./team-strings"

const STEPS = [
  { value: "workspace", label: "Workspace" },
  { value: "team", label: "Invite team" },
  { value: "calendar", label: "Connect calendar" },
  { value: "contacts", label: "Import contacts" },
  { value: "plan", label: "Pick a plan" },
] as const satisfies { value: string; label: Message }[]
type Step = (typeof STEPS)[number]["value"]

const TIMEZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Dublin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore"]
const CALENDARS = ["google-calendar", "outlook"] as const

type Workspace = { name: string; legalName: string; email: string; timezone: string }
type Invite = { key: number; email: string; role: RoleId }
type ContactRow = Omit<Contact, "id" | "createdAt">

const seatsLeft = (state: State) => {
  const plan = state.plans.find(({ id }) => id === state.workspacePlanId)
  return plan ? Math.max(0, plan.seats - state.team.length) : Infinity
}

/** Five short steps that set up a workspace. Each step saves with one store write when you continue, so leaving halfway keeps what you did. */
export function OnboardingWizard() {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const [step, setStep] = React.useState<Step>("workspace")
  const [done, setDone] = React.useState<Set<Step>>(new Set())
  const [skipped, setSkipped] = React.useState<Set<Step>>(new Set())
  const [error, setError] = React.useState("")
  const headings = React.useRef<Partial<Record<Step, HTMLHeadingElement | null>>>({})
  const lastStep = React.useRef(step)
  const index = STEPS.findIndex((entry) => entry.value === step)
  const steps = React.useMemo(() => STEPS.map((entry) => ({ value: entry.value, label: t(entry.label) })), [t])

  const [workspace, setWorkspace] = React.useState<Workspace>(() => ({
    name: state.settings.name, legalName: state.settings.legalName, email: state.settings.email, timezone: state.settings.timezone,
  }))
  const [workspaceErrors, setWorkspaceErrors] = React.useState<Partial<Record<keyof Workspace, string>>>({})
  const [invites, setInvites] = React.useState<Invite[]>([{ key: 0, email: "", role: "member" }])
  const [inviteErrors, setInviteErrors] = React.useState<Record<number, string>>({})
  const [contacts, setContacts] = React.useState<ContactRow[] | null>(null)
  const [planId, setPlanId] = React.useState(state.workspacePlanId)

  React.useEffect(() => {
    if (lastStep.current !== step) headings.current[step]?.focus()
    lastStep.current = step
  }, [step])
  const headingFor = (at: Step) => (node: HTMLHeadingElement | null) => { headings.current[at] = node }

  const advance = (from: Step, how: "done" | "skipped") => {
    setError("")
    if (how === "done") setDone((previous) => new Set(previous).add(from))
    else setSkipped((previous) => new Set(previous).add(from))
    const next = STEPS[STEPS.findIndex((entry) => entry.value === from) + 1]
    if (next) setStep(next.value)
  }

  /* Only the steps already passed can be revisited from the stepper; going forward goes through Continue. */
  const go = (target: Step) => {
    const at = STEPS.findIndex((entry) => entry.value === target)
    if (at > index && !STEPS.slice(0, at).every((entry) => done.has(entry.value) || skipped.has(entry.value))) return false
    setError("")
    setStep(target)
    return true
  }

  const roleChoices = state.roles
    .filter(({ id, permissions }) => id !== "owner" && permissions.every((permission) => can(state, permission)))
    .map(({ id, name }) => ({ value: id, label: t(name as Message) }))

  function saveWorkspace() {
    const next: Partial<Record<keyof Workspace, string>> = {}
    if (!workspace.name.trim()) next.name = t("Enter the workspace name.")
    if (!workspace.legalName.trim()) next.legalName = t("Enter the legal name used on invoices.")
    if (!isEmail(workspace.email)) next.email = t("Enter a valid email address.")
    setWorkspaceErrors(next)
    if (Object.keys(next).length) return
    actions.updateSettings({ name: workspace.name.trim(), legalName: workspace.legalName.trim(), email: workspace.email.trim(), timezone: workspace.timezone })
    advance("workspace", "done")
  }

  function sendInvites() {
    const filled = invites.filter((invite) => invite.email.trim())
    if (!filled.length) return advance("team", "skipped")
    const taken = new Set(state.team.map((member) => member.email.toLowerCase()))
    const seen = new Set<string>()
    const problems: Record<number, string> = {}
    for (const invite of filled) {
      const email = invite.email.trim().toLowerCase()
      if (!isEmail(email)) problems[invite.key] = t("Enter a valid email address.")
      else if (taken.has(email)) problems[invite.key] = t("Already in the workspace.")
      else if (seen.has(email)) problems[invite.key] = t("Listed twice.")
      seen.add(email)
    }
    setInviteErrors(problems)
    if (Object.keys(problems).length) return
    if (filled.length > seatsLeft(state)) return setError(t("Your plan does not have enough seats for these invitations."))
    actions.importMembers(filled.map((invite) => ({ email: invite.email.trim().toLowerCase(), role: invite.role })))
    setInvites([{ key: Date.now(), email: "", role: "member" }])
    advance("team", "done")
  }

  function saveContacts() {
    if (!contacts?.length) return advance("contacts", "skipped")
    actions.importContacts(contacts)
    advance("contacts", "done")
  }

  function finish() {
    if (planId !== state.workspacePlanId) actions.changePlan(planId)
    toaster.success(t("Your workspace is ready"))
    router.navigate("/")
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    try {
      if (step === "workspace") saveWorkspace()
      else if (step === "team") sendInvites()
      else if (step === "calendar") advance("calendar", state.integrations.some((row) => CALENDARS.includes(row.id as typeof CALENDARS[number]) && row.connected) ? "done" : "skipped")
      else if (step === "contacts") saveContacts()
      else finish()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t("Something went wrong. Try again."))
    }
  }

  const blocked: Partial<Record<Step, boolean>> = {
    team: !can(state, "team:write"), calendar: !can(state, "settings:write"), contacts: !can(state, "crm:write"), plan: !can(state, "billing:write"),
  }
  const skippable = step !== "workspace" && step !== "plan"
  const planChanges = planId !== state.workspacePlanId
  const chosenPlan = state.plans.find((plan) => plan.id === planId)

  return (
    <div className={pageStack}>
      <PageHeader title={t("Set up your workspace")} description={t("Five short steps. Each one saves when you continue, and you can skip what doesn’t apply yet.")} />
      <Stepper aria-label={t("Onboarding")} steps={steps} value={step} onValueChange={(target, change) => { if (!go(target as Step)) change.cancel() }} className="gap-[var(--fd-section)]">
        <Card className="py-4">
          <CardContent>
            <StepperList className={cn(
              "[&_[data-slot=stepper-item]]:max-w-none! [&_[data-slot=stepper-item]]:flex-[1_1_0%]! [&_[data-slot=stepper-item]]:p-0!",
              "[&_[data-slot=stepper-step]]:items-center! [&_[data-slot=stepper-step]]:text-center! [&_[data-slot=stepper-title]]:whitespace-normal",
              "[&_[data-slot=stepper-connector]]:start-[calc(50%+var(--stepper-size,1.75rem)/2+0.375rem)]! [&_[data-slot=stepper-connector]]:end-[calc(-50%+var(--stepper-size,1.75rem)/2+0.375rem)]!",
            )} />
          </CardContent>
        </Card>
        <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="min-w-0">
            <form noValidate onSubmit={submit} className="flex flex-col gap-5">
              <div className="grid min-w-0 *:[grid-area:1/1]">
                <StepperPanel value="workspace" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("workspace")} tabIndex={-1} className="outline-none" />}>{t("Your workspace")}</CardTitle>
                    <CardDescription>{t("How your clinic appears to your team, on invoices and in emails to patients.")}</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-4 sm:grid-cols-2">
                    <LabelledField label={t("Workspace name")} name="name" error={workspaceErrors.name}>
                      <Input value={workspace.name} dir="auto" onChange={(event) => { setWorkspace({ ...workspace, name: event.target.value }); setWorkspaceErrors({ ...workspaceErrors, name: undefined }) }} />
                    </LabelledField>
                    <LabelledField label={t("Legal name")} name="legalName" error={workspaceErrors.legalName}>
                      <Input value={workspace.legalName} dir="auto" onChange={(event) => { setWorkspace({ ...workspace, legalName: event.target.value }); setWorkspaceErrors({ ...workspaceErrors, legalName: undefined }) }} />
                    </LabelledField>
                    <LabelledField label={t("Contact email")} name="email" error={workspaceErrors.email} hint={t("Replies to workspace emails go here.")}>
                      <Input type="email" dir="ltr" value={workspace.email} onChange={(event) => { setWorkspace({ ...workspace, email: event.target.value }); setWorkspaceErrors({ ...workspaceErrors, email: undefined }) }} />
                    </LabelledField>
                    <LabelledField label={t("Time zone")}>
                      <Choice label={t("Time zone")} value={workspace.timezone}
                        options={(TIMEZONES.includes(workspace.timezone) ? TIMEZONES : [...TIMEZONES, workspace.timezone]).map((zone) => ({ value: zone, label: zone.replace("_", " ") }))}
                        onChange={(value) => setWorkspace({ ...workspace, timezone: value })} />
                    </LabelledField>
                  </CardContent>
                </StepperPanel>

                <StepperPanel value="team" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("team")} tabIndex={-1} className="outline-none" />}>{t("Invite your team")}</CardTitle>
                    <CardDescription>{Number.isFinite(seatsLeft(state)) ? counted(t, seatsLeft(state), "They get an email to join. {count} seat left on your plan.", "They get an email to join. {count} seats left on your plan.") : t("They get an email to join.")}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    {blocked.team ? <Blocked /> : <>
                      <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_10rem_2.25rem] gap-2 text-[13px] font-medium sm:grid">
                        <span>{t("Email")}</span><span>{t("Role")}</span>
                      </div>
                      <ul className="flex flex-col gap-3">
                        {invites.map((invite, i) => (
                          <li key={invite.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                            <LabelledField label={<span className="sr-only">{fill(t("Email for invitation {number}"), { number: count(i + 1, language) })}</span>} error={inviteErrors[invite.key]} className="col-span-2 gap-0 sm:col-span-1">
                              <Input
                                type="email" dir="ltr" placeholder="name@clinic.example" value={invite.email}
                                onChange={(event) => {
                                  setInvites(invites.map((row) => row.key === invite.key ? { ...row, email: event.target.value } : row))
                                  setInviteErrors({ ...inviteErrors, [invite.key]: "" })
                                }}
                              />
                            </LabelledField>
                            <LabelledField label={<span className="sr-only">{fill(t("Role for invitation {number}"), { number: count(i + 1, language) })}</span>} className="gap-0">
                              <Choice label={fill(t("Role for invitation {number}"), { number: count(i + 1, language) })} value={invite.role} options={roleChoices}
                                onChange={(value) => setInvites(invites.map((row) => row.key === invite.key ? { ...row, role: value as RoleId } : row))} />
                            </LabelledField>
                            <Button
                              type="button" size="icon" variant="ghost" disabled={invites.length === 1}
                              aria-label={fill(t("Remove invitation {number}"), { number: count(i + 1, language) })}
                              onClick={() => setInvites(invites.filter((row) => row.key !== invite.key))}
                            ><Trash2 {...icon} /></Button>
                          </li>
                        ))}
                      </ul>
                      <Button type="button" variant="ghost" className="self-start" disabled={invites.length >= Math.min(10, seatsLeft(state))}
                        onClick={() => setInvites([...invites, { key: Date.now(), email: "", role: "member" }])}>
                        <Plus {...icon} />{t("Add another")}
                      </Button>
                    </>}
                  </CardContent>
                </StepperPanel>

                <StepperPanel value="calendar" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("calendar")} tabIndex={-1} className="outline-none" />}>{t("Connect a calendar")}</CardTitle>
                    <CardDescription>{t("Appointments and staff availability stay in sync both ways.")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {blocked.calendar ? <Blocked /> : <CalendarChoices />}
                  </CardContent>
                </StepperPanel>

                <StepperPanel value="contacts" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("contacts")} tabIndex={-1} className="outline-none" />}>{t("Import your contacts")}</CardTitle>
                    <CardDescription>{t("Bring in the clinic staff and partners you already work with, from a CSV file.")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {blocked.contacts ? <Blocked /> : <ContactImport onRows={setContacts} />}
                  </CardContent>
                </StepperPanel>

                <StepperPanel value="plan" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("plan")} tabIndex={-1} className="outline-none" />}>{t("Pick a plan")}</CardTitle>
                    <CardDescription>{t("Change it any time in billing. A new plan applies on the next bill.")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {blocked.plan ? <Blocked /> : <PlanChoices value={planId} onChange={setPlanId} />}
                  </CardContent>
                </StepperPanel>
              </div>
              {error && <p role="alert" className="px-[var(--card-padding,1.25rem)] text-[13px] text-destructive">{error}</p>}
              <CardFooter className="flex-wrap justify-between gap-2 border-t border-border pt-4">
                {index === 0 ? (
                  <Button variant="ghost" render={<a {...linkProps(router, "/")} />}>{t("Finish later")}</Button>
                ) : (
                  <Button type="button" variant="ghost" onClick={() => go(STEPS[index - 1].value)}>{t("Back")}</Button>
                )}
                <div className="flex gap-2">
                  {skippable && <Button type="button" onClick={() => advance(step, "skipped")}>{t("Skip for now")}</Button>}
                  <Button
                    type="submit" variant="primary"
                    data-agent-confirm={step === "plan" && planChanges ? `Changes the workspace plan to ${chosenPlan?.name ?? planId} and finishes setup`
                      : step === "team" && invites.some((invite) => invite.email.trim()) ? "Sends the workspace invitations" : undefined}
                  >
                    {step === "plan" ? (planChanges ? fill(t("Switch to {plan} and finish"), { plan: translate(language, chosenPlan?.name ?? "") }) : t("Finish setup"))
                      : step === "team" && invites.some((invite) => invite.email.trim()) ? t("Send invitations")
                      : step === "contacts" && contacts?.length ? counted(t, contacts.length, "Import {count} contact", "Import {count} contacts")
                      : t("Continue")}
                  </Button>
                </div>
              </CardFooter>
            </form>
          </Card>
          <Card render={<aside aria-labelledby="setup-progress" />}>
            <CardHeader>
              <CardTitle render={<h2 id="setup-progress" />}>{t("Your setup")}</CardTitle>
              <CardDescription>{fill(t("{done} of {total} done"), { done: count(done.size, language), total: count(STEPS.length, language) })}</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-2.5 text-[13px]">
                {STEPS.map((entry) => {
                  const state = done.has(entry.value) ? "done" : skipped.has(entry.value) ? "skipped" : entry.value === step ? "current" : "todo"
                  return (
                    <li key={entry.value} className="flex items-center gap-2.5" aria-current={state === "current" ? "step" : undefined}>
                      <span aria-hidden className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full text-[11px] shadow-[inset_0_0_0_1px_var(--border)]",
                        state === "done" && "bg-[var(--chart-1)] text-white shadow-none",
                        state === "current" && "shadow-[inset_0_0_0_1.5px_var(--foreground)]",
                      )}>{state === "done" && <Check className="size-3" strokeWidth={2.5} />}</span>
                      <span className={cn("flex-1", state === "current" ? "font-semibold" : state === "todo" && "text-muted-foreground")}>{t(entry.label)}</span>
                      {state === "skipped" && <span className="text-[12px] text-muted-foreground">{t("Skipped")}</span>}
                    </li>
                  )
                })}
              </ol>
            </CardContent>
          </Card>
        </div>
      </Stepper>
    </div>
  )
}

function Blocked() {
  const t = useT()
  return <p className="rounded-[10px] bg-muted/60 p-3 text-[13px] text-muted-foreground">{t("Your role can’t change this. Skip it, and ask an owner or admin to finish it later.")}</p>
}

/** Each calendar connects or disconnects right away: one store write per button. */
function CalendarChoices() {
  const { state, actions } = useStore()
  const t = useT()
  const dt = useDataText()
  const account = me(state)?.email ?? state.settings.email
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {CALENDARS.map((id) => {
        const integration = state.integrations.find((row) => row.id === id)
        if (!integration) return null
        return (
          <li key={id} className="flex min-w-0 flex-col gap-3 rounded-[12px] p-4 shadow-[inset_0_0_0_1px_var(--border)]">
            <div className="flex items-start gap-3">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><CalendarDays {...icon} /></span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center gap-2 text-[14px] font-semibold">{integration.name}{integration.connected && <Badge variant="success">{t("Connected")}</Badge>}</span>
                <span className="text-[12px] text-muted-foreground">{integration.connected ? <bdi>{integration.account}</bdi> : dt(integration.description)}</span>
              </div>
            </div>
            <Button
              type="button" variant={integration.connected ? "ghost" : "default"} className="self-start"
              data-agent-confirm={integration.connected ? `Disconnects ${integration.name}` : undefined}
              onClick={() => actions.setIntegration(id, !integration.connected, integration.connected ? undefined : account)}
            >
              {integration.connected ? t("Disconnect") : fill(t("Connect {name}"), { name: integration.name })}
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

const MAX_CSV_BYTES = 1_000_000
const CONTACT_TEMPLATE = "name,email,title,phone\r\nRuth Hale,ruth.hale@birchline.example,Practice director,+1 207 555 0110\r\n"

/** Reads a CSV with name and email (title and phone optional), shows what will be imported and what can't be. */
function ContactImport({ onRows }: { onRows: (rows: ContactRow[] | null) => void }) {
  const { state } = useStore()
  const t = useT()
  const format = useDashboardFormat()
  const [files, setFiles] = React.useState<File[]>([])
  const [preview, setPreview] = React.useState<ReturnType<typeof readContacts> | null>(null)
  const [unreadable, setUnreadable] = React.useState(false)
  const [fileError, setFileError] = React.useState("")
  const file = files[0]
  /* The workspace as it is when the file is read; the file is parsed once, not again on every store change. */
  const latest = React.useRef(state)
  React.useEffect(() => { latest.current = state })

  React.useEffect(() => {
    setPreview(null)
    setUnreadable(false)
    if (!file) return
    let active = true
    file.text().then((content) => { if (active) setPreview(readContacts(content, latest.current)) }, () => { if (active) setUnreadable(true) })
    return () => { active = false }
  }, [file])

  React.useEffect(() => { onRows(preview?.rows.length && !preview.problem ? preview.rows : null) }, [preview, onRows])

  const problem = fileError || (unreadable ? t("This file could not be read.") : preview?.problem ? t(preview.problem.message as Message).replace("{row}", preview.problem.row === undefined ? "" : format.number(preview.problem.row)) : "")

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <span className="text-muted-foreground">{t("Columns: name and email, plus title and phone if you have them.")}</span>
        <Button type="button" size="sm" variant="ghost" onClick={() => downloadText("larkspur-contacts-template.csv", CONTACT_TEMPLATE)}><Download {...icon} />{t("Download template")}</Button>
      </div>
      <FileInput
        name="contacts-csv" accept={[".csv", "text/csv"]} value={files}
        onValueChange={(next) => {
          if (next[0] && next[0].size > MAX_CSV_BYTES) { setFiles([]); setFileError(t("This file is over 1 MB. Split it into smaller files.")); return }
          setFiles(next)
          setFileError("")
        }}
        onReject={() => { setFiles([]); setFileError(t("Choose a CSV file.")) }}
      >
        <FileInputDropzone>
          <FileInputDropzoneIcon />
          <p className="font-medium text-foreground">{t("Drop your CSV here")}</p>
          <FileInputTrigger>{t("Browse files")}</FileInputTrigger>
        </FileInputDropzone>
        <FileInputList aria-label={t("Selected file")}>
          <FileInputItem>{({ file: selected }) => (
            <>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{selected.name}</span>
              <FileInputItemRemove aria-label={t("Remove file")} />
            </>
          )}</FileInputItem>
        </FileInputList>
      </FileInput>
      {problem && <p role="alert" className="text-[13px] text-destructive">{problem}</p>}
      {preview && !preview.problem && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px]" role="status">
            {counted(t, preview.rows.length, "{count} contact ready to import", "{count} contacts ready to import")}
            {preview.skipped > 0 && <span className="text-muted-foreground"> · {counted(t, preview.skipped, "{count} row skipped (missing or repeated email)", "{count} rows skipped (missing or repeated email)")}</span>}
          </p>
          {preview.rows.length > 0 && (
            <div className="overflow-x-auto rounded-[10px] shadow-[inset_0_0_0_1px_var(--border)]">
              <table className="w-full text-start text-[13px]">
                <caption className="sr-only">{t("First rows of the import")}</caption>
                <thead className="text-[12px] text-muted-foreground">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2 text-start font-medium">{t("Name")}</th>
                    <th scope="col" className="px-3 py-2 text-start font-medium">{t("Email")}</th>
                    <th scope="col" className="px-3 py-2 text-start font-medium max-sm:hidden">{t("Title")}</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.slice(0, 5).map((row) => (
                    <tr key={row.email} className="border-b border-border last:border-0">
                      <td className="px-3 py-2 font-medium" dir="auto">{row.name}</td>
                      <td className="px-3 py-2"><bdi>{row.email}</bdi></td>
                      <td className="px-3 py-2 text-muted-foreground max-sm:hidden" dir="auto">{row.title || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.rows.length > 5 && <p className="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">{fill(t("And {count} more"), { count: format.number(preview.rows.length - 5) })}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function readContacts(text: string, state: State) {
  const result = readMemberCsv(text)
  if (result.malformedRow !== undefined) return { rows: [], skipped: 0, problem: { message: "Row {row} has an invalid quoted field.", row: result.malformedRow } }
  const headerAt = result.rows.findIndex((row) => row.some(Boolean))
  const headers = result.rows[headerAt]?.map((head) => head.trim().toLowerCase()) ?? []
  const at = (name: string) => headers.indexOf(name)
  if (at("email") < 0 || at("name") < 0) return { rows: [], skipped: 0, problem: { message: "Include name and email columns." } }
  const owner = me(state)?.id ?? state.team[0].id
  const seen = new Set(state.contacts.map((contact) => contact.email.toLowerCase()))
  const rows: ContactRow[] = []
  let skipped = 0
  for (const cells of result.rows.slice(headerAt + 1)) {
    if (!cells.some(Boolean)) continue
    const email = (cells[at("email")] ?? "").trim().toLowerCase()
    const name = (cells[at("name")] ?? "").trim()
    if (!isEmail(email) || !name || seen.has(email)) { skipped++; continue }
    seen.add(email)
    rows.push({
      name, email, title: at("title") >= 0 ? cells[at("title")]?.trim() ?? "" : "", phone: at("phone") >= 0 ? cells[at("phone")]?.trim() || undefined : undefined,
      ownerId: owner, status: "active", tags: [], notes: "",
    })
  }
  if (rows.length > 5000) return { rows: [], skipped: 0, problem: { message: "Import up to 5,000 contacts at a time." } }
  if (!rows.length && !skipped) return { rows, skipped, problem: { message: "Add at least one contact below the header." } }
  return { rows, skipped, problem: undefined }
}

function PlanChoices({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { state } = useStore()
  const t = useT()
  const dt = useDataText()
  const format = useDashboardFormat()
  return (
    <RadioGroup aria-label={t("Plan")} value={value} onValueChange={(next) => typeof next === "string" && onChange(next)} className="grid gap-3 md:grid-cols-3">
      {state.plans.map((plan) => {
        const fewSeats = plan.seats < state.team.length
        const littleStorage = plan.storageGb * 1e9 < storageUsed(state)
        const tooSmall = fewSeats || littleStorage
        return (
          <label key={plan.id} data-disabled={tooSmall ? "" : undefined} className="flex cursor-pointer flex-col gap-3 rounded-[12px] p-4 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50">
            <span className="flex items-center gap-2.5">
              <Radio value={plan.id} disabled={tooSmall} />
              <span className="font-semibold">{plan.name}</span>
              {plan.id === state.workspacePlanId && <Badge variant="secondary" className="ms-auto">{t("Current")}</Badge>}
            </span>
            <span className="flex items-baseline gap-1">
              <bdi className="text-[22px] leading-none font-semibold tracking-tight tabular-nums">{format.money(plan.price)}</bdi>
              <span className="text-muted-foreground">{t("/ month")}</span>
            </span>
            <span className="text-muted-foreground">{fewSeats ? t("Your team needs more seats.") : littleStorage ? t("Choose a plan with enough storage for your files.") : dt(plan.description)}</span>
            <span className="mt-auto flex flex-col gap-1 border-t border-border pt-3 text-[12px]">
              <span>{counted(t, plan.seats, "{count} seat", "{count} seats")}</span>
              <span>{fill(t("{count} GB storage"), { count: format.number(plan.storageGb) })}</span>
            </span>
          </label>
        )
      })}
    </RadioGroup>
  )
}
