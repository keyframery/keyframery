<script lang="ts">
  import { Check, Plus, Trash2 } from "@lucide/svelte"
  import { tick, untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"
  import { Stepper, StepperPanel } from "$lib/components/keyframery/stepper"
  import { cn } from "$lib/utils"

  import { isEmail } from "./auth-service"
  import type { RoleId } from "./data"
  import StepperList from "./localized-stepper-list.svelte"
  import { count } from "./format"
  import { translate, useLanguage, useT } from "./i18n"
  import { Choice, icon, LabelledField, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import CalendarChoices from "./onboarding-calendars.svelte"
  import ContactImport from "./onboarding-contacts.svelte"
  import { calendarIntegrations, onboardingSteps, timezones, type ContactRow, type OnboardingStep } from "./onboarding-kit"
  import PlanChoices from "./onboarding-plans.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { availableSeats, roleOptions } from "./settings-team"
  import { can, toaster, useStore } from "./store.svelte"
  import { counted, fill } from "./team-strings"

  type Workspace = { name: string; legalName: string; email: string; timezone: string }
  type Invite = { key: number; email: string; role: RoleId }

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const instanceId = $props.id()
  let step = $state<OnboardingStep>("workspace")
  let done = $state.raw(new Set<OnboardingStep>())
  let skipped = $state.raw(new Set<OnboardingStep>())
  let error = $state("")
  let index = $derived(onboardingSteps.findIndex((entry) => entry.value === step))
  let steps = $derived(onboardingSteps.map((entry) => ({ value: entry.value, label: t(entry.label) })))
  let lastStep: OnboardingStep = "workspace"
  let workspace = $state<Workspace>(untrack(() => {
    const { name, legalName, email, timezone } = store.state.settings
    return { name, legalName, email, timezone }
  }))
  let workspaceErrors = $state<Partial<Record<keyof Workspace, string>>>({})
  let nextInviteKey = 1
  let invites = $state<Invite[]>([{ key: 0, email: "", role: "member" }])
  let inviteErrors = $state<Record<number, string>>({})
  let contacts = $state.raw<ContactRow[] | null>(null)
  let planId = $state(untrack(() => store.state.workspacePlanId))
  let seats = $derived(availableSeats(store.state))
  let roles = $derived(roleOptions(store.state))
  let blocked = $derived({
    team: !can(store.state, "team:write"), calendar: !can(store.state, "settings:write"),
    contacts: !can(store.state, "crm:write"), plan: !can(store.state, "billing:write"),
  })
  let skippable = $derived(step !== "workspace" && step !== "plan")
  let planChanges = $derived(planId !== store.state.workspacePlanId)
  let chosenPlan = $derived(store.state.plans.find(({ id }) => id === planId))
  let hasInvites = $derived(invites.some((invite) => invite.email.trim()))
  const headingId = (at: string) => `${instanceId}-${at}`
  const number = (value: number) => count(value, language())

  $effect(() => {
    const current = step
    if (lastStep === current) return
    lastStep = current
    void tick().then(() => { if (step === current) document.getElementById(headingId(current))?.focus() })
  })

  function advance(from: OnboardingStep, how: "done" | "skipped") {
    error = ""
    if (how === "done") done = new Set(done).add(from)
    else skipped = new Set(skipped).add(from)
    const next = onboardingSteps[onboardingSteps.findIndex((entry) => entry.value === from) + 1]
    if (next) step = next.value
  }

  function go(target: string) {
    const at = onboardingSteps.findIndex((entry) => entry.value === target)
    if (at < 0 || (at > index && !onboardingSteps.slice(0, at).every((entry) => done.has(entry.value) || skipped.has(entry.value)))) return false
    error = ""
    step = onboardingSteps[at].value
    return true
  }

  function changeWorkspace(key: keyof Workspace, value: string) {
    workspace[key] = value
    workspaceErrors[key] = undefined
  }

  function addInvite() {
    invites.push({ key: nextInviteKey++, email: "", role: "member" })
  }

  function saveWorkspace() {
    const next: Partial<Record<keyof Workspace, string>> = {}
    if (!workspace.name.trim()) next.name = t("Enter the workspace name.")
    if (!workspace.legalName.trim()) next.legalName = t("Enter the legal name used on invoices.")
    if (!isEmail(workspace.email)) next.email = t("Enter a valid email address.")
    workspaceErrors = next
    if (Object.keys(next).length) return
    store.actions.updateSettings({ name: workspace.name.trim(), legalName: workspace.legalName.trim(), email: workspace.email.trim(), timezone: workspace.timezone })
    advance("workspace", "done")
  }

  function sendInvites() {
    const filled = invites.filter((invite) => invite.email.trim())
    if (!filled.length) return advance("team", "skipped")
    const taken = new Set(store.state.team.map((member) => member.email.toLowerCase()))
    const seen = new Set<string>()
    const problems: Record<number, string> = {}
    for (const invite of filled) {
      const email = invite.email.trim().toLowerCase()
      if (!isEmail(email)) problems[invite.key] = t("Enter a valid email address.")
      else if (taken.has(email)) problems[invite.key] = t("Already in the workspace.")
      else if (seen.has(email)) problems[invite.key] = t("Listed twice.")
      seen.add(email)
    }
    inviteErrors = problems
    if (Object.keys(problems).length) return
    if (filled.length > seats) {
      error = t("Your plan does not have enough seats for these invitations.")
      return
    }
    store.actions.importMembers(filled.map(({ email, role }) => ({ email: email.trim().toLowerCase(), role })))
    invites = [{ key: nextInviteKey++, email: "", role: "member" }]
    advance("team", "done")
  }

  function saveContacts() {
    if (!contacts?.length) return advance("contacts", "skipped")
    store.actions.importContacts(contacts)
    advance("contacts", "done")
  }

  function finish() {
    if (planChanges && !blocked.plan) store.actions.changePlan(planId)
    toaster.success(t("Your workspace is ready"))
    router.navigate("/")
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    try {
      if (step === "workspace") saveWorkspace()
      else if (step === "team") sendInvites()
      else if (step === "calendar") advance("calendar", store.state.integrations.some((row) => calendarIntegrations.includes(row.id) && row.connected) ? "done" : "skipped")
      else if (step === "contacts") saveContacts()
      else finish()
    } catch (problem) {
      error = problem instanceof Error ? problem.message : t("Something went wrong. Try again.")
    }
  }
</script>

{#snippet panelHeader(at: OnboardingStep, title: string, detail: string)}
  <CardHeader>
    <CardTitle class="outline-none">{#snippet render({ props })}<h2 {...props} id={headingId(at)} tabindex="-1">{title}</h2>{/snippet}</CardTitle>
    <CardDescription>{detail}</CardDescription>
  </CardHeader>
{/snippet}
{#snippet noAccess()}
  <p class="rounded-[10px] bg-muted/60 p-3 text-[13px] text-muted-foreground">{t("Your role can’t change this. Skip it, and ask an owner or admin to finish it later.")}</p>
{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Set up your workspace")} description={t("Five short steps. Each one saves when you continue, and you can skip what doesn’t apply yet.")} />
  <Stepper aria-label={t("Onboarding")} {steps} value={step} onValueChange={(next, change) => { if (!go(next)) change.cancel() }} class="gap-[var(--fd-section)]">
    <Card class="py-4">
      <CardContent>
        <StepperList class={cn(
          "[&_[data-slot=stepper-item]]:max-w-none! [&_[data-slot=stepper-item]]:flex-[1_1_0%]! [&_[data-slot=stepper-item]]:p-0!",
          "[&_[data-slot=stepper-step]]:items-center! [&_[data-slot=stepper-step]]:text-center! [&_[data-slot=stepper-title]]:whitespace-normal",
          "[&_[data-slot=stepper-connector]]:start-[calc(50%+var(--stepper-size,1.75rem)/2+0.375rem)]! [&_[data-slot=stepper-connector]]:end-[calc(-50%+var(--stepper-size,1.75rem)/2+0.375rem)]!",
        )} />
      </CardContent>
    </Card>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_300px]">
      <Card class="min-w-0">
        <form novalidate onsubmit={submit} class="flex flex-col gap-5">
          <div class="grid min-w-0 *:[grid-area:1/1]">
            <StepperPanel value="workspace" class="flex flex-col gap-4">
              {@render panelHeader("workspace", t("Your workspace"), t("How your clinic appears to your team, on invoices and in emails to patients."))}
              <CardContent class="grid gap-4 sm:grid-cols-2">
                <LabelledField label={t("Workspace name")} name="name" error={workspaceErrors.name}>
                  <Input value={workspace.name} dir="auto" oninput={(event) => changeWorkspace("name", event.currentTarget.value)} />
                </LabelledField>
                <LabelledField label={t("Legal name")} name="legalName" error={workspaceErrors.legalName}>
                  <Input value={workspace.legalName} dir="auto" oninput={(event) => changeWorkspace("legalName", event.currentTarget.value)} />
                </LabelledField>
                <LabelledField label={t("Contact email")} name="email" error={workspaceErrors.email} hint={t("Replies to workspace emails go here.")}>
                  <Input type="email" dir="ltr" value={workspace.email} oninput={(event) => changeWorkspace("email", event.currentTarget.value)} />
                </LabelledField>
                <LabelledField label={t("Time zone")}>
                  <Choice label={t("Time zone")} value={workspace.timezone}
                    options={(timezones.includes(workspace.timezone) ? timezones : [...timezones, workspace.timezone]).map((zone) => ({ value: zone, label: zone.replace("_", " ") }))}
                    onChange={(value) => changeWorkspace("timezone", value)} />
                </LabelledField>
              </CardContent>
            </StepperPanel>
            <StepperPanel value="team" class="flex flex-col gap-4">
              {@render panelHeader("team", t("Invite your team"), Number.isFinite(seats)
                ? counted(t, seats, "They get an email to join. {count} seat left on your plan.", "They get an email to join. {count} seats left on your plan.")
                : t("They get an email to join."))}
              <CardContent class="flex flex-col gap-3">
                {#if blocked.team}
                  {@render noAccess()}
                {:else}
                  <div aria-hidden="true" class="hidden grid-cols-[minmax(0,1fr)_10rem_2.25rem] gap-2 text-[13px] font-medium sm:grid">
                    <span>{t("Email")}</span><span>{t("Role")}</span>
                  </div>
                  <ul class="flex flex-col gap-3">
                    {#each invites as invite, i (invite.key)}
                      <li class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                        <LabelledField error={inviteErrors[invite.key]} class="col-span-2 gap-0 sm:col-span-1">
                          {#snippet label()}<span class="sr-only">{fill(t("Email for invitation {number}"), { number: number(i + 1) })}</span>{/snippet}
                          <Input type="email" dir="ltr" placeholder="name@clinic.example" value={invite.email}
                            oninput={(event) => { invite.email = event.currentTarget.value; inviteErrors[invite.key] = "" }} />
                        </LabelledField>
                        <LabelledField class="gap-0">
                          {#snippet label()}<span class="sr-only">{fill(t("Role for invitation {number}"), { number: number(i + 1) })}</span>{/snippet}
                          <Choice label={fill(t("Role for invitation {number}"), { number: number(i + 1) })} value={invite.role} options={roles} onChange={(value) => { invite.role = value }} />
                        </LabelledField>
                        <Button type="button" size="icon" variant="ghost" disabled={invites.length === 1}
                          aria-label={fill(t("Remove invitation {number}"), { number: number(i + 1) })}
                          onclick={() => { invites = invites.filter((row) => row.key !== invite.key) }}><Trash2 {...icon} /></Button>
                      </li>
                    {/each}
                  </ul>
                  <Button type="button" variant="ghost" class="self-start" disabled={invites.length >= Math.min(10, seats)} onclick={addInvite}>
                    <Plus {...icon} />{t("Add another")}
                  </Button>
                {/if}
              </CardContent>
            </StepperPanel>
            <StepperPanel value="calendar" class="flex flex-col gap-4">
              {@render panelHeader("calendar", t("Connect a calendar"), t("Appointments and staff availability stay in sync both ways."))}
              <CardContent>{#if blocked.calendar}{@render noAccess()}{:else}<CalendarChoices />{/if}</CardContent>
            </StepperPanel>
            <StepperPanel value="contacts" class="flex flex-col gap-4">
              {@render panelHeader("contacts", t("Import your contacts"), t("Bring in the clinic staff and partners you already work with, from a CSV file."))}
              <CardContent>{#if blocked.contacts}{@render noAccess()}{:else}<ContactImport onRows={(rows) => { contacts = rows }} />{/if}</CardContent>
            </StepperPanel>
            <StepperPanel value="plan" class="flex flex-col gap-4">
              {@render panelHeader("plan", t("Pick a plan"), t("Change it any time in billing. A new plan applies on the next bill."))}
              <CardContent>{#if blocked.plan}{@render noAccess()}{:else}<PlanChoices value={planId} onChange={(value) => { planId = value }} />{/if}</CardContent>
            </StepperPanel>
          </div>
          {#if error}<p role="alert" class="px-[var(--card-padding,1.25rem)] text-[13px] text-destructive">{error}</p>{/if}
          <CardFooter class="flex-wrap justify-between gap-2 border-t border-border pt-4">
            {#if index === 0}
              <LinkButton variant="ghost" link={linkProps(router, "/")}>{t("Finish later")}</LinkButton>
            {:else}
              <Button type="button" variant="ghost" onclick={() => go(onboardingSteps[index - 1].value)}>{t("Back")}</Button>
            {/if}
            <div class="flex gap-2">
              {#if skippable}<Button type="button" onclick={() => advance(step, "skipped")}>{t("Skip for now")}</Button>{/if}
              <Button type="submit" variant="primary" data-agent-confirm={step === "plan" && planChanges ? `Changes the workspace plan to ${chosenPlan?.name ?? planId} and finishes setup`
                : step === "team" && hasInvites ? "Sends the workspace invitations" : undefined}>
                {step === "plan" ? (planChanges ? fill(t("Switch to {plan} and finish"), { plan: translate(t.language, chosenPlan?.name ?? "") }) : t("Finish setup"))
                  : step === "team" && hasInvites ? t("Send invitations")
                  : step === "contacts" && contacts?.length ? counted(t, contacts.length, "Import {count} contact", "Import {count} contacts")
                  : t("Continue")}
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
      <Card>
        {#snippet render({ props, state, children })}
          <aside {...props} aria-labelledby={headingId("progress")}>{@render children?.(state)}</aside>
        {/snippet}
        <CardHeader>
          <CardTitle>{#snippet render({ props })}<h2 {...props} id={headingId("progress")}>{t("Your setup")}</h2>{/snippet}</CardTitle>
          <CardDescription>{fill(t("{done} of {total} done"), { done: number(done.size), total: number(onboardingSteps.length) })}</CardDescription>
        </CardHeader>
        <CardContent>
          <ol class="flex flex-col gap-2.5 text-[13px]">
            {#each onboardingSteps as entry (entry.value)}
              {@const progress = done.has(entry.value) ? "done" : skipped.has(entry.value) ? "skipped" : entry.value === step ? "current" : "todo"}
              <li class="flex items-center gap-2.5" aria-current={progress === "current" ? "step" : undefined}>
                <span aria-hidden="true" class={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full text-[11px] shadow-[inset_0_0_0_1px_var(--border)]",
                  progress === "done" && "bg-[var(--chart-1)] text-white shadow-none",
                  progress === "current" && "shadow-[inset_0_0_0_1.5px_var(--foreground)]",
                )}>{#if progress === "done"}<Check class="size-3" strokeWidth={2.5} />{/if}</span>
                <span class={cn("flex-1", progress === "current" ? "font-semibold" : progress === "todo" && "text-muted-foreground")}>{t(entry.label)}</span>
                {#if progress === "skipped"}<span class="text-[12px] text-muted-foreground">{t("Skipped")}</span>{/if}
              </li>
            {/each}
          </ol>
        </CardContent>
      </Card>
    </div>
  </Stepper>
</div>
