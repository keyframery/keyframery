<script setup lang="ts">
import { computed, mergeProps, nextTick, ref, watch } from "vue"
import { Plus, Trash2 } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Combobox, ComboboxContent, ComboboxControl, ComboboxEmpty, ComboboxInput, ComboboxItems, ComboboxList, ComboboxTrigger, type ListAnnouncement } from "@/components/keyframery/combobox"
import { Input } from "@/components/keyframery/input"
import { Stepper, StepperPanel } from "@/components/keyframery/stepper"
import { Textarea } from "@/components/keyframery/textarea"

import { closeDateError } from "../crm-fields"
import { counted, dealLineName, fill } from "../crm-strings"
import { amountMessages, asciiDigits, closeDateAt, parseUsd, today } from "../crm-values"
import { iso, NOW, type DealLine } from "../data"
import { count, date, money } from "../format"
import { translate, useLanguage, useT, type Message } from "../i18n"
import LocalizedStepperList from "../kit/LocalizedStepperList.vue"
import { Choice, FrontdeskDatePicker, icon, LabelledField, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"

import { can, me, newId, useStore } from "../store"

import ReviewField from "./ReviewField.vue"

const STEPS = [
  { value: "details", label: "Deal details" },
  { value: "items", label: "Line items" },
  { value: "review", label: "Review" },
] as const satisfies { value: string; label: Message }[]

type Step = (typeof STEPS)[number]["value"]
type Details = {
  name: string
  companyId: string | null
  contactId: string | null
  ownerId: string | null
  stageId: string | null
  closeDate: string | null
  notes: string
}
type Errors = Partial<Record<keyof Details | "value" | "quantity" | "save", string>>


const readerLanguage = useLanguage()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const announcement = computed(() => readerLanguage.value === "en" ? undefined : (change: ListAnnouncement) => {
  if (change.type === "removed") return fill(t("{label} removed"), { label: change.label })
  if (change.loading) return t("Loading")
  if (!change.count) return t("No results")
  return counted(t, change.count, "{count} result", "{count} results")
})
const activeMembers = computed(() => state.team.filter((person) => person.status === "active"))
const openStages = computed(() => state.dealStages.filter((stage) => stage.kind === "open"))

const initialDetails = (): Details => {
    const linked = state.contacts.find((person) => person.id === router.query.get("contact"))
    const preferred = router.query.get("company") ?? linked?.companyId
    const company = state.companies.find((record) => record.id === preferred)
    const stage = openStages.value.find((record) => record.id === router.query.get("stage")) ?? openStages.value[0]
    return {
      name: "", companyId: company?.id ?? null,
      contactId: company && linked?.companyId === company.id ? linked.id : null,
      ownerId: me(state)?.id ?? null, stageId: stage?.id ?? null, closeDate: null, notes: "",
    }
  }
const details = ref(initialDetails())
const step = ref<Step>("details")
const lines = ref<DealLine[]>([])
const quote = ref("")
const planId = ref(state.plans[0]?.id ?? "")
const quantity = ref<string | null>(null)
const lineName = (line: { name: string; planId?: string }) => dealLineName(line, state.plans.find((record) => record.id === line.planId)?.name, t)
const quantityText = computed(() => quantity.value ?? count(1, readerLanguage.value))
const errors = ref<Errors>({})
const form = ref<HTMLFormElement>()
const headings: Partial<Record<Step, HTMLHeadingElement>> = {}
let submitted = false
const steps = computed(() => STEPS.map((entry) => ({ value: entry.value, label: t(entry.label) })))

watch(step, async (next) => {
  await nextTick()
  headings[next]?.focus()
})
function saveHeading(at: Step, node: unknown) {
  if (node instanceof HTMLHeadingElement) headings[at] = node
}

const company = computed(() => state.companies.find((record) => record.id === details.value.companyId))
const contacts = computed(() => state.contacts.filter((person) => company.value && person.companyId === company.value.id))
const contact = computed(() => contacts.value.find((person) => person.id === details.value.contactId))
const owner = computed(() => activeMembers.value.find((person) => person.id === details.value.ownerId))
const stage = computed(() => openStages.value.find((record) => record.id === details.value.stageId))
const plan = computed(() => state.plans.find((record) => record.id === planId.value))
const quoted = computed(() => parseUsd(quote.value, readerLanguage.value))
const value = computed(() => lines.value.length ? lines.value.reduce((total, line) => total + line.price * line.quantity, 0) : quoted.value.cents ?? 0)
const priced = computed(() => Number.isSafeInteger(value.value) && value.value > 0)
const index = computed(() => STEPS.findIndex((entry) => entry.value === step.value))

function update<K extends keyof Details>(key: K, value: Details[K]) {
    details.value = { ...details.value, [key]: value, ...(key === "companyId" && value !== details.value.companyId ? { contactId: null } : {}) }
    errors.value = { ...errors.value, [key]: undefined }
  }
function validate(at: Step): Errors {
    const next: Errors = {}
    if (at === "details") {
      if (!details.value.name.trim()) next.name = t("Enter a deal name.")
      if (!company.value) next.companyId = t("Choose a company.")
      if (!owner.value) next.ownerId = t("Choose an active owner.")
      if (!stage.value) next.stageId = t("Choose an open stage.")
      // The picker preserves its last committed value while the user corrects invalid text.
      const dateInput = step.value === "details" ? form.value?.querySelector<HTMLInputElement>("[data-close-date] input") : null
      const dateError = closeDateError(details.value.closeDate, dateInput, readerLanguage.value)
      if (dateError) next.closeDate = t(dateError)
    }
    if (at === "items" && !priced.value) {
      next.value = t(!lines.value.length && quoted.value.error === "tooLarge" ? amountMessages.tooLarge : "Enter a quoted value greater than zero, or add a plan.")
    }
    return next
  }
function go(target: string) {
    const next = STEPS.findIndex((entry) => entry.value === target)
    if (next < 0) return false
    for (const entry of STEPS.slice(0, next >= index.value ? next : 0)) {
      const invalid = validate(entry.value)
      if (Object.keys(invalid).length) {
        step.value = entry.value
        errors.value = invalid
        return false
      }
    }
    step.value = STEPS[next].value
    errors.value = {}
    return true
  }
function addPlan() {
    const selectedPlan = plan.value
    if (!selectedPlan) return
    const digits = asciiDigits(quantityText.value.trim())
    const quantityCount = Number(digits)
    if (!/^\d+$/.test(digits) || !Number.isSafeInteger(quantityCount) || quantityCount < 1) {
      errors.value = { ...errors.value, quantity: t("Enter a whole quantity greater than zero.") }
      return
    }
    const existing = lines.value.find((line) => line.planId === selectedPlan.id)
    const added = quantityCount * (existing?.price ?? selectedPlan.yearlyPrice)
    if (!Number.isSafeInteger(added + (lines.value.length ? value.value : 0))) {
      errors.value = { ...errors.value, quantity: t("This quantity makes the deal value too large.") }
      return
    }
    lines.value = existing
      ? lines.value.map((line) => line.id === existing.id ? { ...line, quantity: line.quantity + quantityCount } : line)
      : [...lines.value, { id: newId("deal-line"), name: fill(t("{plan} annual plan"), { plan: selectedPlan.name }), planId: selectedPlan.id, quantity: quantityCount, price: selectedPlan.yearlyPrice }]
    quantity.value = null
    errors.value = {}
  }
function submit(event: SubmitEvent) {
    event.preventDefault()
    if (step.value !== "review") {
      go(STEPS[index.value + 1].value)
      return
    }
    if (submitted || !can(state, "crm:write") || !go("review") || !company.value || !owner.value || !stage.value || !details.value.closeDate) return
    try {
      submitted = true
      const deal = actions.createDeal({
        name: details.value.name.trim(), companyId: company.value.id, contactId: contact.value?.id, ownerId: owner.value.id,
        stageId: stage.value.id, probability: stage.value.probability, value: value.value, currency: "USD", notes: details.value.notes.trim(),
        createdAt: iso(Math.max(NOW, Date.now())), expectedCloseAt: closeDateAt(details.value.closeDate), lineItems: lines.value,
      })
      router.navigate(`/crm/deals/${encodeURIComponent(deal.id)}`)
    } catch (error) {
      submitted = false
      errors.value = { save: error instanceof Error ? error.message : t("Could not create the deal. Try again.") }
    }
  }
const companyOptions = computed(() => [...state.companies].sort((a, b) => a.name.localeCompare(b.name)).map((record) => ({ value: record.id, label: record.name })))
const dealValue = computed(() => priced.value ? money(value.value, readerLanguage.value) : "—")
</script>

<template>
  <div :class="pageStack">
      <PageHeader :back='{ to: "/crm/deals", label: t("Deals") }' :title='t("Create deal")'><template #description><bdi>{{ t("Add an opportunity to the sales pipeline.") }}</bdi></template></PageHeader>
      <Stepper :aria-label='t("Create deal")' :steps="steps" :value="step" @value-change="(target, change) => { if (!go(target)) change.cancel() }" class="gap-[var(--fd-section)]">
        <Card class="py-4">
          <CardContent>
            <LocalizedStepperList class="rtl:[&_[data-slot=stepper-item]]:pr-0 rtl:[&_[data-slot=stepper-item]]:ps-3 rtl:[&_[data-slot=stepper-connector]]:right-[calc(var(--stepper-size,1.75rem)+10px)] rtl:[&_[data-slot=stepper-connector]]:left-2.5" />
          </CardContent>
        </Card>
        <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card class="min-w-0">
            <form ref="form" novalidate @submit="submit" class="flex flex-col gap-5">
              <div class="grid min-w-0 *:[grid-area:1/1]">
                <StepperPanel value="details" class="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle><template #render="{ props, children }"><h2 v-bind="props" :ref="(node) => saveHeading('details', node)" tabindex="-1" class="outline-none"><component :is="children" /></h2></template>{{ t("Deal details") }}</CardTitle>
                  </CardHeader>
                  <CardContent class="grid gap-4 sm:grid-cols-2">
                    <LabelledField :label='t("Deal name")' name="name" :error="errors.name" class="sm:col-span-2">
                      <Input :value="details.name" @input='(event) => update("name", (event.target as HTMLInputElement).value)' :placeholder='t("e.g. Birchline clinic rollout")' dir="auto" />
                    </LabelledField>
                    <LabelledField :label='t("Company")' :error="errors.companyId">
                      <Combobox :announcement="announcement" :items="companyOptions" :value="details.companyId" @value-change='(value) => update("companyId", typeof value === "string" ? value : null)'>
                        <ComboboxControl class="w-full">
                          <ComboboxInput :aria-label='t("Company")' :aria-invalid="!!errors.companyId" :placeholder='t("Search companies")' />
                          <ComboboxTrigger :aria-label='t("Show companies")' />
                        </ComboboxControl>
                        <ComboboxContent>
                          <ComboboxEmpty>{{ t("No matching companies.") }}</ComboboxEmpty>
                          <ComboboxList v-slot="{ state: list }"><ComboboxItems :items="list.items" /></ComboboxList>
                        </ComboboxContent>
                      </Combobox>
                    </LabelledField>
                    <LabelledField :label='t("Contact")'>
                      <Choice :label='t("Contact")' :value='company ? contact?.id ?? "none" : null' @change='(value) => update("contactId", value === "none" ? null : value)' :disabled="!company" :placeholder='t("Choose a company first")' :options='[{ value: "none", label: t("No contact") }, ...contacts.map((record) => ({ value: record.id, label: record.name }))]' />
                    </LabelledField>
                    <LabelledField :label='t("Owner")' :error="errors.ownerId">
                      <Choice :label='t("Owner")' :value="details.ownerId" @change='(value) => update("ownerId", value)' :options="activeMembers.map((person) => ({ value: person.id, label: person.name }))" :placeholder='t("Choose an owner")' />
                    </LabelledField>
                    <LabelledField :label='t("Stage")' :error="errors.stageId">
                      <Choice :label='t("Stage")' :value="details.stageId" @change='(value) => update("stageId", value)' :options="openStages.map((record) => ({ value: record.id, label: translate(readerLanguage, record.name) }))" :placeholder='t("Choose a stage")' />
                    </LabelledField>
                    <LabelledField :label='t("Expected close date")' :error="errors.closeDate">
                      <div data-close-date class="contents">
                        <FrontdeskDatePicker :label='t("Expected close date")' :min="today()" :value="details.closeDate" @change='(value) => update("closeDate", value)' />
                      </div>
                    </LabelledField>
                    <LabelledField :label='t("Notes")' name="notes" class="sm:col-span-2">
                      <Textarea :value="details.notes" @input='(event) => update("notes", (event.target as HTMLInputElement).value)' :placeholder='t("Add context for the sales team")' dir="auto" />
                    </LabelledField>
                  </CardContent>
                </StepperPanel>
                <StepperPanel value="items" class="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle><template #render="{ props, children }"><h2 v-bind="props" :ref="(node) => saveHeading('items', node)" tabindex="-1" class="outline-none"><component :is="children" /></h2></template>{{ t("Line items") }}</CardTitle>
                    <CardDescription>{{ t("Add annual plans or enter a quoted value.") }}</CardDescription>
                  </CardHeader>
                  <CardContent class="flex flex-col gap-4">
                    <template v-if="lines.length > 0"><ul class="divide-y divide-border border-y border-border" :aria-label='t("Added plans")'>
                        <template v-for="(line) in lines" :key="line.id"><li class="flex items-center gap-2.5 py-2.5">
                            <div class="min-w-0 flex-1">
                              <p class="text-[13px] font-medium">{{ lineName(line) }}</p>
                              <p class="text-[12px] text-muted-foreground" dir="auto">{{ count(line.quantity, readerLanguage) }} × {{ money(line.price, readerLanguage) }}</p>
                            </div>
                            <bdi class="text-[13px] font-medium tabular-nums">{{ money(line.price * line.quantity, readerLanguage) }}</bdi>
                            <Button type="button" size="icon" variant="ghost" :aria-label='fill(t("Remove {item}"), { item: lineName(line) })' @click="lines = lines.filter((item) => item.id !== line.id)">
                              <Trash2 v-bind="icon" />
                            </Button>
                          </li></template>
                      </ul></template>
                    <template v-if="state.plans.length > 0"><div class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto]">
                        <LabelledField :label='t("Annual plan")' class="col-span-2 sm:col-span-1">
                          <Choice :label='t("Annual plan")' :value="planId" @change="planId = $event" :options="state.plans.map((record) => ({ value: record.id, label: `${record.name} · ${money(record.yearlyPrice, readerLanguage)}` }))" />
                        </LabelledField>
                        <LabelledField :label='t("Quantity")' name="quantity" :error="errors.quantity">
                          <Input dir="ltr" inputmode="numeric" :value="quantityText" @input="(event) => { quantity = (event.target as HTMLInputElement).value; errors = {} }" @key-down='(event: KeyboardEvent) => {
                              if (event.key !== "Enter" || event.isComposing) return
                              event.preventDefault()
                              addPlan()
                            }' />
                        </LabelledField>
                        <Button type="button" :disabled="!plan" @click="addPlan"><Plus v-bind="icon" />{{ t("Add plan") }}</Button>
                      </div></template>
                    <template v-if="lines.length === 0"><LabelledField :label='t("Quoted value (USD)")' name="value" :error="errors.value">
                        <Input dir="ltr" inputmode="decimal" :placeholder='t("0.00")' :value="quote" @input="(event) => { quote = (event.target as HTMLInputElement).value; errors = {} }" class="sm:max-w-48" />
                      </LabelledField></template>
                    <template v-if="lines.length > 0 && errors.value"><p role="alert" class="text-[13px] text-destructive">{{ errors.value }}</p></template>
                  </CardContent>
                </StepperPanel>
                <StepperPanel value="review" class="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle><template #render="{ props, children }"><h2 v-bind="props" :ref="(node) => saveHeading('review', node)" tabindex="-1" class="outline-none"><component :is="children" /></h2></template>{{ t("Review deal") }}</CardTitle>
                    <CardDescription>{{ t("Check the opportunity before adding it to the pipeline.") }}</CardDescription>
                  </CardHeader>
                  <CardContent class="flex flex-col gap-4">
                    <dl class="grid gap-x-5 gap-y-3 text-[13px] sm:grid-cols-2">
                      <ReviewField :label='t("Deal name")'>{{ details.name.trim() }}</ReviewField>
                      <ReviewField :label='t("Company")'>{{ company?.name }}</ReviewField>
                      <ReviewField :label='t("Contact")'>{{ contact?.name ?? t("No contact") }}</ReviewField>
                      <ReviewField :label='t("Owner")'>{{ owner?.name }}</ReviewField>
                      <ReviewField :label='t("Stage")'>{{ stage && translate(readerLanguage, stage.name) }}</ReviewField>
                      <ReviewField :label='t("Expected close date")'>{{ details.closeDate && date(details.closeDate, readerLanguage) }}</ReviewField>
                      <template v-if="!!details.notes.trim()"><ReviewField :label='t("Notes")' wide>{{ details.notes.trim() }}</ReviewField></template>
                    </dl>
                    <template v-if="lines.length > 0"><ul :aria-label='t("Line items")' class="divide-y divide-border border-y border-border text-[13px]">
                        <template v-for="(line) in lines" :key="line.id"><li class="flex items-baseline justify-between gap-2.5 py-2.5">
                            <span>{{ line.name }} <span class="text-muted-foreground">× {{ count(line.quantity, readerLanguage) }}</span></span>
                            <bdi class="shrink-0 font-medium tabular-nums">{{ money(line.price * line.quantity, readerLanguage) }}</bdi>
                          </li></template>
                      </ul></template>
                    <template v-if="errors.save"><p role="alert" class="text-[13px] text-destructive">{{ errors.save }}</p></template>
                  </CardContent>
                </StepperPanel>
              </div>
              <CardFooter class="justify-between border-t border-border pt-4">
                <template v-if="index === 0"><Button variant="ghost"><template #render="{ props, children }"><a v-bind='mergeProps(props, linkProps(router, "/crm/deals"))'><component :is="children" /></a></template>{{ t("Cancel") }}</Button></template><template v-else><Button type="button" variant="ghost" @click="() => go(STEPS[index - 1].value)">{{ t("Back") }}</Button></template>
                <Button type="submit" variant="primary">
                  <template v-if='step === "review"'>{{ t("Create deal") }} <bdi class="tabular-nums">{{ dealValue }}</bdi></template><template v-else>{{ t("Continue") }}</template>
                </Button>
              </CardFooter>
            </form>
          </Card>
          <Card><template #render="{ props, children }"><aside v-bind="props"><component :is="children" /></aside></template>
            <CardHeader>
              <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Deal value") }}</CardTitle>
              <bdi class="text-[24px] leading-tight font-semibold tracking-tight tabular-nums" dir="ltr">{{ dealValue }}</bdi>
            </CardHeader>
            <template v-if="stage"><CardContent class="border-t border-border pt-4 text-[13px]">
                <dl class="grid gap-2">
                  <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t("Stage") }}</dt><dd>{{ translate(readerLanguage, stage.name) }}</dd></div>
                  <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t("Win probability") }}</dt><dd class="tabular-nums">{{ fill(t("{number}%"), { number: count(stage.probability, readerLanguage) }) }}</dd></div>
                </dl>
              </CardContent></template>
          </Card>
        </div>
      </Stepper>
    </div>
</template>
