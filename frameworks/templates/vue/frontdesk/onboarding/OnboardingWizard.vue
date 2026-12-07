<script setup lang="ts">
import { Check, Plus, Trash2 } from "@lucide/vue"
import { computed, mergeProps, reactive, ref, useId, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Input } from "@/components/keyframery/input"
import { Stepper, StepperPanel } from "@/components/keyframery/stepper"
import { cn } from "@/lib/utils"

import { isEmail } from "../auth-service"
import type { RoleId } from "../data"
import { count, counted, fill } from "../format"
import { translate, useT, type Message } from "../i18n"
import { Choice, icon, LabelledField, PageHeader, pageStack } from "../kit"
import LocalizedStepperList from "../kit/LocalizedStepperList.vue"
import { linkProps, useRouter } from "../router"
import { can, toaster, useStore } from "../store"
import CalendarChoices from "./CalendarChoices.vue"
import ContactImport from "./ContactImport.vue"
import { CALENDARS, type ContactRow } from "./onboarding"
import PlanChoices from "./PlanChoices.vue"

const STEPS = [
  { value: "workspace", label: "Workspace", title: "Your workspace", description: "How your clinic appears to your team, on invoices and in emails to patients." },
  { value: "team", label: "Invite team", title: "Invite your team", description: "They get an email to join." },
  { value: "calendar", label: "Connect calendar", title: "Connect a calendar", description: "Appointments and staff availability stay in sync both ways." },
  { value: "contacts", label: "Import contacts", title: "Import your contacts", description: "Bring in the clinic staff and partners you already work with, from a CSV file." },
  { value: "plan", label: "Pick a plan", title: "Pick a plan", description: "Change it any time in billing. A new plan applies on the next bill." },
] as const satisfies { value: string; label: Message; title: Message; description: Message }[]
type Step = (typeof STEPS)[number]["value"]
const TIMEZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Dublin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore"]
type Workspace = { name: string; legalName: string; email: string; timezone: string }
type Invite = { key: number; email: string; role: RoleId }

const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const progressId = useId()
const headings: Partial<Record<Step, HTMLElement>> = {}
const step = ref<Step>("workspace")
const done = reactive(new Set<Step>())
const skipped = reactive(new Set<Step>())
const error = ref("")
const index = computed(() => STEPS.findIndex((entry) => entry.value === step.value))
const steps = computed(() => STEPS.map((entry) => ({ value: entry.value, label: t(entry.label) })))
const workspace = reactive<Workspace>({
  name: state.settings.name, legalName: state.settings.legalName, email: state.settings.email, timezone: state.settings.timezone,
})
const workspaceErrors = ref<Partial<Record<keyof Workspace, string>>>({})
const invites = ref<Invite[]>([{ key: 0, email: "", role: "member" }])
let nextInvite = 1
const inviteErrors = ref<Record<number, string>>({})
const contacts = ref<ContactRow[] | null>(null)
const planId = ref(state.workspacePlanId)
const chosenPlan = computed(() => state.plans.find((plan) => plan.id === planId.value))
const planChanges = computed(() => planId.value !== state.workspacePlanId)
const hasInvites = computed(() => invites.value.some((invite) => invite.email.trim()))
const seatsLeft = computed(() => {
  const plan = state.plans.find(({ id }) => id === state.workspacePlanId)
  return plan ? Math.max(0, plan.seats - state.team.length) : Infinity
})
const roleChoices = computed(() => state.roles
  .filter(({ id, permissions }) => id !== "owner" && permissions.every((permission) => can(state, permission)))
  .map(({ id, name }) => ({ value: id, label: translate(t.language, name) })))
const blocked = computed<Partial<Record<Step, boolean>>>(() => ({
  team: !can(state, "team:write"), calendar: !can(state, "settings:write"),
  contacts: !can(state, "crm:write"), plan: !can(state, "billing:write"),
}))
const timezoneChoices = computed(() => (TIMEZONES.includes(workspace.timezone) ? TIMEZONES : [...TIMEZONES, workspace.timezone])
  .map((zone) => ({ value: zone, label: zone.replace("_", " ") })))
const progress = computed(() => STEPS.map((entry) => ({
  ...entry,
  status: done.has(entry.value) ? "done" : skipped.has(entry.value) ? "skipped" : entry.value === step.value ? "current" : "todo",
})))

watch(step, (next) => headings[next]?.focus(), { flush: "post" })

function headingFor(at: Step, element: unknown) {
  if (element instanceof HTMLElement) headings[at] = element
  else delete headings[at]
}
function advance(from: Step, how: "done" | "skipped") {
  error.value = ""
  if (how === "done") done.add(from)
  else skipped.add(from)
  const next = STEPS[STEPS.findIndex((entry) => entry.value === from) + 1]
  if (next) step.value = next.value
}
function go(target: Step) {
  const at = STEPS.findIndex((entry) => entry.value === target)
  if (at < 0 || (at > index.value && !STEPS.slice(0, at).every((entry) => done.has(entry.value) || skipped.has(entry.value)))) return false
  error.value = ""
  step.value = target
  return true
}
function updateField(key: keyof Workspace, event: Event) {
  workspace[key] = (event.target as HTMLInputElement).value
  delete workspaceErrors.value[key]
}
function saveWorkspace() {
  const next: Partial<Record<keyof Workspace, string>> = {}
  if (!workspace.name.trim()) next.name = t("Enter the workspace name.")
  if (!workspace.legalName.trim()) next.legalName = t("Enter the legal name used on invoices.")
  if (!isEmail(workspace.email)) next.email = t("Enter a valid email address.")
  workspaceErrors.value = next
  if (Object.keys(next).length) return
  actions.updateSettings({ name: workspace.name.trim(), legalName: workspace.legalName.trim(), email: workspace.email.trim(), timezone: workspace.timezone })
  advance("workspace", "done")
}
function updateInvite(invite: Invite, event: Event) {
  invite.email = (event.target as HTMLInputElement).value
  delete inviteErrors.value[invite.key]
}
function sendInvites() {
  const filled = invites.value.filter((invite) => invite.email.trim())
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
  inviteErrors.value = problems
  if (Object.keys(problems).length) return
  if (filled.length > seatsLeft.value) {
    error.value = t("Your plan does not have enough seats for these invitations.")
    return
  }
  actions.importMembers(filled.map((invite) => ({ email: invite.email.trim().toLowerCase(), role: invite.role })))
  invites.value = [{ key: nextInvite++, email: "", role: "member" }]
  advance("team", "done")
}
function saveContacts() {
  if (!contacts.value?.length) return advance("contacts", "skipped")
  actions.importContacts(contacts.value)
  contacts.value = null
  advance("contacts", "done")
}
function finish() {
  if (planChanges.value) actions.changePlan(planId.value)
  toaster.success(t("Your workspace is ready"))
  router.navigate("/")
}
function submit() {
  try {
    if (step.value === "workspace") saveWorkspace()
    else if (step.value === "team") sendInvites()
    else if (step.value === "calendar") advance("calendar", state.integrations.some((row) => CALENDARS.some((id) => id === row.id) && row.connected) ? "done" : "skipped")
    else if (step.value === "contacts") saveContacts()
    else finish()
  } catch (problem) {
    error.value = problem instanceof Error ? problem.message : t("Something went wrong. Try again.")
  }
}
const submitLabel = computed(() => {
  if (step.value === "plan") return planChanges.value ? fill(t("Switch to {plan} and finish"), { plan: translate(t.language, chosenPlan.value?.name ?? "") }) : t("Finish setup")
  if (step.value === "team" && hasInvites.value) return t("Send invitations")
  if (step.value === "contacts" && contacts.value?.length) return counted(t, contacts.value.length, "Import {count} contact", "Import {count} contacts")
  return t("Continue")
})
const confirm = computed(() => step.value === "plan" && planChanges.value ? `Changes the workspace plan to ${chosenPlan.value?.name ?? planId.value} and finishes setup`
  : step.value === "team" && hasInvites.value ? "Sends the workspace invitations" : undefined)
function description(entry: (typeof STEPS)[number]) {
  return entry.value === "team" && Number.isFinite(seatsLeft.value)
    ? counted(t, seatsLeft.value, "They get an email to join. {count} seat left on your plan.", "They get an email to join. {count} seats left on your plan.")
    : t(entry.description)
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Set up your workspace')" :description="t('Five short steps. Each one saves when you continue, and you can skip what doesn’t apply yet.')" />
    <Stepper :aria-label="t('Onboarding')" :steps="steps" :value="step" class="gap-[var(--fd-section)]"
      @value-change="(target, change) => { if (!go(target as Step)) change.cancel() }"
    >
      <Card class="py-4">
        <CardContent>
          <LocalizedStepperList class="[&_[data-slot=stepper-item]]:max-w-none! [&_[data-slot=stepper-item]]:flex-[1_1_0%]! [&_[data-slot=stepper-item]]:p-0! [&_[data-slot=stepper-step]]:items-center! [&_[data-slot=stepper-step]]:text-center! [&_[data-slot=stepper-title]]:whitespace-normal [&_[data-slot=stepper-connector]]:start-[calc(50%+var(--stepper-size,1.75rem)/2+0.375rem)]! [&_[data-slot=stepper-connector]]:end-[calc(-50%+var(--stepper-size,1.75rem)/2+0.375rem)]!" />
        </CardContent>
      </Card>
      <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card class="min-w-0">
          <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
            <div class="grid min-w-0 *:[grid-area:1/1]">
              <StepperPanel v-for="entry in STEPS" :key="entry.value" :value="entry.value" class="flex flex-col gap-4">
                <CardHeader>
                  <CardTitle>
                    <template #render="{ props, children }"><h2 v-bind="props" :ref="node => headingFor(entry.value, node)" tabindex="-1" class="outline-none"><component :is="children" /></h2></template>
                    {{ t(entry.title) }}
                  </CardTitle>
                  <CardDescription>{{ description(entry) }}</CardDescription>
                </CardHeader>
                <CardContent v-if="entry.value === 'workspace'" class="grid gap-4 sm:grid-cols-2">
                  <LabelledField :label="t('Workspace name')" name="name" :error="workspaceErrors.name">
                    <Input :value="workspace.name" dir="auto" @input="updateField('name', $event)" />
                  </LabelledField>
                  <LabelledField :label="t('Legal name')" name="legalName" :error="workspaceErrors.legalName">
                    <Input :value="workspace.legalName" dir="auto" @input="updateField('legalName', $event)" />
                  </LabelledField>
                  <LabelledField :label="t('Contact email')" name="email" :error="workspaceErrors.email" :hint="t('Replies to workspace emails go here.')">
                    <Input type="email" dir="ltr" :value="workspace.email" @input="updateField('email', $event)" />
                  </LabelledField>
                  <LabelledField :label="t('Time zone')">
                    <Choice :label="t('Time zone')" :value="workspace.timezone" :options="timezoneChoices" @change="workspace.timezone = $event" />
                  </LabelledField>
                </CardContent>
                <CardContent v-else :class="entry.value === 'team' && 'flex flex-col gap-3'">
                  <p v-if="blocked[entry.value]" class="rounded-[10px] bg-muted/60 p-3 text-[13px] text-muted-foreground">{{ t("Your role can’t change this. Skip it, and ask an owner or admin to finish it later.") }}</p>
                  <template v-else-if="entry.value === 'team'">
                    <div aria-hidden="true" class="hidden grid-cols-[minmax(0,1fr)_10rem_2.25rem] gap-2 text-[13px] font-medium sm:grid">
                      <span>{{ t("Email") }}</span><span>{{ t("Role") }}</span>
                    </div>
                    <ul class="flex flex-col gap-3">
                      <li v-for="(invite, i) in invites" :key="invite.key" class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                        <LabelledField :error="inviteErrors[invite.key]" class="col-span-2 gap-0 sm:col-span-1">
                          <template #label><span class="sr-only">{{ fill(t("Email for invitation {number}"), { number: count(i + 1, t.language) }) }}</span></template>
                          <Input type="email" dir="ltr" placeholder="name@clinic.example" :value="invite.email" @input="updateInvite(invite, $event)" />
                        </LabelledField>
                        <LabelledField class="gap-0">
                          <template #label><span class="sr-only">{{ fill(t("Role for invitation {number}"), { number: count(i + 1, t.language) }) }}</span></template>
                          <Choice :label="fill(t('Role for invitation {number}'), { number: count(i + 1, t.language) })" :value="invite.role" :options="roleChoices" @change="invite.role = $event as RoleId" />
                        </LabelledField>
                        <Button type="button" size="icon" variant="ghost" :disabled="invites.length === 1"
                          :aria-label="fill(t('Remove invitation {number}'), { number: count(i + 1, t.language) })" @click="invites = invites.filter((row) => row.key !== invite.key)">
                          <Trash2 v-bind="icon" />
                        </Button>
                      </li>
                    </ul>
                    <Button type="button" variant="ghost" class="self-start" :disabled="invites.length >= Math.min(10, seatsLeft)"
                      @click="invites.push({ key: nextInvite++, email: '', role: 'member' })">
                      <Plus v-bind="icon" />{{ t("Add another") }}
                    </Button>
                  </template>
                  <CalendarChoices v-else-if="entry.value === 'calendar'" />
                  <ContactImport v-else-if="entry.value === 'contacts'" @rows="contacts = $event" />
                  <PlanChoices v-else :value="planId" @change="planId = $event" />
                </CardContent>
              </StepperPanel>
            </div>
            <p v-if="error" role="alert" class="px-[var(--card-padding,1.25rem)] text-[13px] text-destructive">{{ error }}</p>
            <CardFooter class="flex-wrap justify-between gap-2 border-t border-border pt-4">
              <Button v-if="index === 0" variant="ghost">
                <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/'))"><component :is="children" /></a></template>
                {{ t("Finish later") }}
              </Button>
              <Button v-else type="button" variant="ghost" @click="go(STEPS[index - 1].value)">{{ t("Back") }}</Button>
              <div class="flex gap-2">
                <Button v-if="step !== 'workspace' && step !== 'plan'" type="button" @click="advance(step, 'skipped')">{{ t("Skip for now") }}</Button>
                <Button type="submit" variant="primary" :data-agent-confirm="confirm">{{ submitLabel }}</Button>
              </div>
            </CardFooter>
          </form>
        </Card>
        <Card>
          <template #render="{ props, children }"><aside v-bind="props" :aria-labelledby="progressId"><component :is="children" /></aside></template>
          <CardHeader>
            <CardTitle>
              <template #render="{ props, children }"><h2 v-bind="props" :id="progressId"><component :is="children" /></h2></template>
              {{ t("Your setup") }}
            </CardTitle>
            <CardDescription>{{ fill(t("{done} of {total} done"), { done: count(done.size, t.language), total: count(STEPS.length, t.language) }) }}</CardDescription>
          </CardHeader>
          <CardContent>
            <ol class="flex flex-col gap-2.5 text-[13px]">
              <li v-for="entry in progress" :key="entry.value" class="flex items-center gap-2.5" :aria-current="entry.status === 'current' ? 'step' : undefined">
                <span aria-hidden="true" :class="cn(
                  'grid size-5 shrink-0 place-items-center rounded-full text-[11px] shadow-[inset_0_0_0_1px_var(--border)]',
                  entry.status === 'done' && 'bg-[var(--chart-1)] text-white shadow-none',
                  entry.status === 'current' && 'shadow-[inset_0_0_0_1.5px_var(--foreground)]',
                )">
                  <Check v-if="entry.status === 'done'" class="size-3" :stroke-width="2.5" />
                </span>
                <span class="flex-1" :class="{ 'font-semibold': entry.status === 'current', 'text-muted-foreground': entry.status === 'todo' }">{{ t(entry.label) }}</span>
                <span v-if="entry.status === 'skipped'" class="text-[12px] text-muted-foreground">{{ t("Skipped") }}</span>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </Stepper>
  </div>
</template>
