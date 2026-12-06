"use client"

import { Plus, Trash2 } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Combobox, ComboboxContent, ComboboxControl, ComboboxEmpty, ComboboxInput, ComboboxItems, ComboboxList, ComboboxTrigger } from "@/components/ui/combobox"
import { Input } from "@/components/ui/input"
import { Stepper, StepperPanel } from "@/components/ui/stepper"
import { Textarea } from "@/components/ui/textarea"

import { closeDateError } from "./crm-fields"
import { dealLineName, fill } from "./crm-strings"
import { amountMessages, asciiDigits, closeDateAt, parseUsd, today } from "./crm-values"
import { iso, NOW, type DealLine } from "./data"
import { FrontdeskDatePicker } from "./date-picker"
import { count, date, money } from "./format"
import { translate, useLanguage, useListAnnouncement, useT, type Message } from "./i18n"
import { Choice, icon, LabelledField, pageStack, PageHeader } from "./kit"
import { linkProps, useRouter } from "./router"
import { StepperList } from "./stepper-list"
import { can, me, newId, useStore } from "./store"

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

export function CreateDealWizard() {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const announcement = useListAnnouncement()
  const activeMembers = state.team.filter((person) => person.status === "active")
  const openStages = state.dealStages.filter((stage) => stage.kind === "open")

  const [details, setDetails] = React.useState<Details>(() => {
    const linked = state.contacts.find((person) => person.id === router.query.get("contact"))
    const preferred = router.query.get("company") ?? linked?.companyId
    const company = state.companies.find((record) => record.id === preferred)
    const stage = openStages.find((record) => record.id === router.query.get("stage")) ?? openStages[0]
    return {
      name: "", companyId: company?.id ?? null,
      contactId: company && linked?.companyId === company.id ? linked.id : null,
      ownerId: me(state)?.id ?? null, stageId: stage?.id ?? null, closeDate: null, notes: "",
    }
  })
  const [step, setStep] = React.useState<Step>("details")
  const [lines, setLines] = React.useState<DealLine[]>([])
  const [quote, setQuote] = React.useState("")
  const [planId, setPlanId] = React.useState(state.plans[0]?.id ?? "")
  const [quantity, setQuantity] = React.useState<string | null>(null)
  const quantityText = quantity ?? count(1, readerLanguage)
  const [errors, setErrors] = React.useState<Errors>({})
  const form = React.useRef<HTMLFormElement>(null)
  const headings = React.useRef<Partial<Record<Step, HTMLHeadingElement | null>>>({})
  const lastStep = React.useRef(step)
  const submitted = React.useRef(false)
  const steps = React.useMemo(() => STEPS.map((entry) => ({ value: entry.value, label: t(entry.label) })), [t])

  // Each panel has its own heading; focus the one the person just arrived at.
  React.useEffect(() => {
    if (lastStep.current !== step) headings.current[step]?.focus()
    lastStep.current = step
  }, [step])
  const headingFor = (at: Step) => (node: HTMLHeadingElement | null) => { headings.current[at] = node }

  const company = state.companies.find((record) => record.id === details.companyId)
  const contacts = state.contacts.filter((person) => company && person.companyId === company.id)
  const contact = contacts.find((person) => person.id === details.contactId)
  const owner = activeMembers.find((person) => person.id === details.ownerId)
  const stage = openStages.find((record) => record.id === details.stageId)
  const plan = state.plans.find((record) => record.id === planId)
  const quoted = parseUsd(quote, readerLanguage)
  const value = lines.length ? lines.reduce((total, line) => total + line.price * line.quantity, 0) : quoted.cents ?? 0
  const priced = Number.isSafeInteger(value) && value > 0
  const index = STEPS.findIndex((entry) => entry.value === step)

  function update<K extends keyof Details>(key: K, value: Details[K]) {
    setDetails((previous) => ({ ...previous, [key]: value, ...(key === "companyId" && value !== previous.companyId ? { contactId: null } : {}) }))
    setErrors((previous) => ({ ...previous, [key]: undefined }))
  }

  function validate(at: Step): Errors {
    const next: Errors = {}
    if (at === "details") {
      if (!details.name.trim()) next.name = t("Enter a deal name.")
      if (!company) next.companyId = t("Choose a company.")
      if (!owner) next.ownerId = t("Choose an active owner.")
      if (!stage) next.stageId = t("Choose an open stage.")
      // The picker preserves its last committed value while the user corrects invalid text.
      const dateInput = step === "details" ? form.current?.querySelector<HTMLInputElement>("[data-close-date] input") : null
      const dateError = closeDateError(details.closeDate, dateInput, readerLanguage)
      if (dateError) next.closeDate = t(dateError)
    }
    if (at === "items" && !priced) {
      next.value = t(!lines.length && quoted.error === "tooLarge" ? amountMessages.tooLarge : "Enter a quoted value greater than zero, or add a plan.")
    }
    return next
  }

  function go(target: string) {
    const next = STEPS.findIndex((entry) => entry.value === target)
    if (next < 0) return false
    for (const entry of STEPS.slice(0, next >= index ? next : 0)) {
      const invalid = validate(entry.value)
      if (Object.keys(invalid).length) {
        setStep(entry.value)
        setErrors(invalid)
        return false
      }
    }
    setStep(STEPS[next].value)
    setErrors({})
    return true
  }

  function addPlan() {
    if (!plan) return
    const digits = asciiDigits(quantityText.trim())
    const quantityCount = Number(digits)
    if (!/^\d+$/.test(digits) || !Number.isSafeInteger(quantityCount) || quantityCount < 1) {
      setErrors((previous) => ({ ...previous, quantity: t("Enter a whole quantity greater than zero.") }))
      return
    }
    const existing = lines.find((line) => line.planId === plan.id)
    const added = quantityCount * (existing?.price ?? plan.yearlyPrice)
    if (!Number.isSafeInteger(added + (lines.length ? value : 0))) {
      setErrors((previous) => ({ ...previous, quantity: t("This quantity makes the deal value too large.") }))
      return
    }
    setLines(existing
      ? lines.map((line) => line.id === existing.id ? { ...line, quantity: line.quantity + quantityCount } : line)
      : [...lines, { id: newId("deal-line"), name: `${plan.name} annual plan`, planId: plan.id, quantity: quantityCount, price: plan.yearlyPrice }])
    setQuantity(null)
    setErrors({})
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step !== "review") {
      go(STEPS[index + 1].value)
      return
    }
    if (submitted.current || !can(state, "crm:write") || !go("review") || !company || !owner || !stage || !details.closeDate) return
    try {
      submitted.current = true
      const deal = actions.createDeal({
        name: details.name.trim(), companyId: company.id, contactId: contact?.id, ownerId: owner.id,
        stageId: stage.id, probability: stage.probability, value, currency: "USD", notes: details.notes.trim(),
        createdAt: iso(Math.max(NOW, Date.now())), expectedCloseAt: closeDateAt(details.closeDate), lineItems: lines,
      })
      router.navigate(`/crm/deals/${encodeURIComponent(deal.id)}`)
    } catch (error) {
      submitted.current = false
      setErrors({ save: error instanceof Error ? error.message : t("Could not create the deal. Try again.") })
    }
  }

  const companyOptions = [...state.companies].sort((a, b) => a.name.localeCompare(b.name)).map((record) => ({ value: record.id, label: record.name }))
  const dealValue = priced ? money(value, readerLanguage) : "—"

  return (
    <div className={pageStack}>
      <PageHeader
        back={{ to: "/crm/deals", label: t("Deals") }}
        title={t("Create deal")}
        description={<bdi>{t("Add an opportunity to the sales pipeline.")}</bdi>}
      />
      <Stepper aria-label={t("Create deal")} steps={steps} value={step} onValueChange={(target, change) => { if (!go(target)) change.cancel() }} className="gap-[var(--fd-section)]">
        <Card className="py-4">
          <CardContent>
            <StepperList className="rtl:[&_[data-slot=stepper-item]]:pr-0 rtl:[&_[data-slot=stepper-item]]:ps-3 rtl:[&_[data-slot=stepper-connector]]:right-[calc(var(--stepper-size,1.75rem)+10px)] rtl:[&_[data-slot=stepper-connector]]:left-2.5" />
          </CardContent>
        </Card>
        <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="min-w-0">
            <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-5">
              <div className="grid min-w-0 *:[grid-area:1/1]">
                <StepperPanel value="details" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("details")} tabIndex={-1} className="outline-none" />}>{t("Deal details")}</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-4 sm:grid-cols-2">
                    <LabelledField label={t("Deal name")} name="name" error={errors.name} className="sm:col-span-2">
                      <Input value={details.name} onChange={(event) => update("name", event.target.value)} placeholder={t("e.g. Birchline clinic rollout")} dir="auto" />
                    </LabelledField>
                    <LabelledField label={t("Company")} error={errors.companyId}>
                      <Combobox announcement={announcement} items={companyOptions} value={details.companyId} onValueChange={(value) => update("companyId", typeof value === "string" ? value : null)}>
                        <ComboboxControl className="w-full">
                          <ComboboxInput aria-label={t("Company")} aria-invalid={!!errors.companyId} placeholder={t("Search companies")} />
                          <ComboboxTrigger aria-label={t("Show companies")} />
                        </ComboboxControl>
                        <ComboboxContent>
                          <ComboboxEmpty>{t("No matching companies.")}</ComboboxEmpty>
                          <ComboboxList>{(list) => <ComboboxItems items={list.items} />}</ComboboxList>
                        </ComboboxContent>
                      </Combobox>
                    </LabelledField>
                    <LabelledField label={t("Contact")}>
                      <Choice label={t("Contact")} value={company ? contact?.id ?? "none" : null} onChange={(value) => update("contactId", value === "none" ? null : value)}
                        disabled={!company} placeholder={t("Choose a company first")}
                        options={[{ value: "none", label: t("No contact") }, ...contacts.map((record) => ({ value: record.id, label: record.name }))]} />
                    </LabelledField>
                    <LabelledField label={t("Owner")} error={errors.ownerId}>
                      <Choice label={t("Owner")} value={details.ownerId} onChange={(value) => update("ownerId", value)}
                        options={activeMembers.map((person) => ({ value: person.id, label: person.name }))} placeholder={t("Choose an owner")} />
                    </LabelledField>
                    <LabelledField label={t("Stage")} error={errors.stageId}>
                      <Choice label={t("Stage")} value={details.stageId} onChange={(value) => update("stageId", value)}
                        options={openStages.map((record) => ({ value: record.id, label: translate(readerLanguage, record.name) }))} placeholder={t("Choose a stage")} />
                    </LabelledField>
                    <LabelledField label={t("Expected close date")} error={errors.closeDate}>
                      <div data-close-date className="contents">
                        <FrontdeskDatePicker label={t("Expected close date")} min={today()} value={details.closeDate} onChange={(value) => update("closeDate", value)} />
                      </div>
                    </LabelledField>
                    <LabelledField label={t("Notes")} name="notes" className="sm:col-span-2">
                      <Textarea value={details.notes} onChange={(event) => update("notes", event.target.value)} placeholder={t("Add context for the sales team")} dir="auto" />
                    </LabelledField>
                  </CardContent>
                </StepperPanel>
                <StepperPanel value="items" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("items")} tabIndex={-1} className="outline-none" />}>{t("Line items")}</CardTitle>
                    <CardDescription>{t("Add annual plans or enter a quoted value.")}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    {lines.length > 0 && (
                      <ul className="divide-y divide-border border-y border-border" aria-label={t("Added plans")}>
                        {lines.map((line) => (
                          <li key={line.id} className="flex items-center gap-2.5 py-2.5">
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-medium">{dealLineName(line, state.plans.find((record) => record.id === line.planId)?.name, t)}</p>
                              <p className="text-[12px] text-muted-foreground" dir="auto">{count(line.quantity, readerLanguage)} × {money(line.price, readerLanguage)}</p>
                            </div>
                            <bdi className="text-[13px] font-medium tabular-nums">{money(line.price * line.quantity, readerLanguage)}</bdi>
                            <Button type="button" size="icon" variant="ghost" aria-label={fill(t("Remove {item}"), { item: dealLineName(line, state.plans.find((record) => record.id === line.planId)?.name, t) })} onClick={() => setLines((previous) => previous.filter((item) => item.id !== line.id))}>
                              <Trash2 {...icon} />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {state.plans.length > 0 && (
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto]">
                        <LabelledField label={t("Annual plan")} className="col-span-2 sm:col-span-1">
                          <Choice label={t("Annual plan")} value={planId} onChange={setPlanId}
                            options={state.plans.map((record) => ({ value: record.id, label: `${record.name} · ${money(record.yearlyPrice, readerLanguage)}` }))} />
                        </LabelledField>
                        <LabelledField label={t("Quantity")} name="quantity" error={errors.quantity}>
                          <Input dir="ltr" inputMode="numeric" value={quantityText} onChange={(event) => { setQuantity(event.target.value); setErrors({}) }}
                            onKeyDown={(event) => {
                              // Enter adds the plan here; it never submits the step.
                              if (event.key !== "Enter" || event.nativeEvent.isComposing) return
                              event.preventDefault()
                              addPlan()
                            }} />
                        </LabelledField>
                        <Button type="button" disabled={!plan} onClick={addPlan}><Plus {...icon} />{t("Add plan")}</Button>
                      </div>
                    )}
                    {lines.length === 0 && (
                      <LabelledField label={t("Quoted value (USD)")} name="value" error={errors.value}>
                        <Input dir="ltr" inputMode="decimal" placeholder={t("0.00")} value={quote} onChange={(event) => { setQuote(event.target.value); setErrors({}) }} className="sm:max-w-48" />
                      </LabelledField>
                    )}
                    {lines.length > 0 && errors.value && <p role="alert" className="text-[13px] text-destructive">{errors.value}</p>}
                  </CardContent>
                </StepperPanel>
                <StepperPanel value="review" className="flex flex-col gap-4">
                  <CardHeader>
                    <CardTitle render={<h2 ref={headingFor("review")} tabIndex={-1} className="outline-none" />}>{t("Review deal")}</CardTitle>
                    <CardDescription>{t("Check the opportunity before adding it to the pipeline.")}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <dl className="grid gap-x-5 gap-y-3 text-[13px] sm:grid-cols-2">
                      <ReviewField label={t("Deal name")}>{details.name.trim()}</ReviewField>
                      <ReviewField label={t("Company")}>{company?.name}</ReviewField>
                      <ReviewField label={t("Contact")}>{contact?.name ?? t("No contact")}</ReviewField>
                      <ReviewField label={t("Owner")}>{owner?.name}</ReviewField>
                      <ReviewField label={t("Stage")}>{stage && translate(readerLanguage, stage.name)}</ReviewField>
                      <ReviewField label={t("Expected close date")}>{details.closeDate && date(details.closeDate, readerLanguage)}</ReviewField>
                      {!!details.notes.trim() && <ReviewField label={t("Notes")} wide>{details.notes.trim()}</ReviewField>}
                    </dl>
                    {lines.length > 0 && (
                      <ul aria-label={t("Line items")} className="divide-y divide-border border-y border-border text-[13px]">
                        {lines.map((line) => (
                          <li key={line.id} className="flex items-baseline justify-between gap-2.5 py-2.5">
                            <span>{line.name} <span className="text-muted-foreground">× {count(line.quantity, readerLanguage)}</span></span>
                            <bdi className="shrink-0 font-medium tabular-nums">{money(line.price * line.quantity, readerLanguage)}</bdi>
                          </li>
                        ))}
                      </ul>
                    )}
                    {errors.save && <p role="alert" className="text-[13px] text-destructive">{errors.save}</p>}
                  </CardContent>
                </StepperPanel>
              </div>
              <CardFooter className="justify-between border-t border-border pt-4">
                {index === 0 ? (
                  <Button variant="ghost" render={<a {...linkProps(router, "/crm/deals")} />}>{t("Cancel")}</Button>
                ) : (
                  <Button type="button" variant="ghost" onClick={() => go(STEPS[index - 1].value)}>{t("Back")}</Button>
                )}
                <Button type="submit" variant="primary">
                  {step === "review" ? <>{t("Create deal")} <bdi className="tabular-nums">{dealValue}</bdi></> : t("Continue")}
                </Button>
              </CardFooter>
            </form>
          </Card>
          <Card render={<aside />}>
            <CardHeader>
              <CardTitle render={<h2 />}>{t("Deal value")}</CardTitle>
              <bdi className="text-[24px] leading-tight font-semibold tracking-tight tabular-nums" dir="ltr">{dealValue}</bdi>
            </CardHeader>
            {stage && (
              <CardContent className="border-t border-border pt-4 text-[13px]">
                <dl className="grid gap-2">
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{t("Stage")}</dt><dd>{translate(readerLanguage, stage.name)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{t("Win probability")}</dt><dd className="tabular-nums">{fill(t("{number}%"), { number: count(stage.probability, readerLanguage) })}</dd></div>
                </dl>
              </CardContent>
            )}
          </Card>
        </div>
      </Stepper>
    </div>
  )
}

function ReviewField({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium whitespace-pre-wrap wrap-anywhere" dir="auto">{children}</dd>
    </div>
  )
}
