<script lang="ts">
  import { Plus, Trash2 } from "@lucide/svelte"
  import { tick, untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Combobox, ComboboxContent, ComboboxControl, ComboboxEmpty, ComboboxInput, ComboboxList, ComboboxTrigger } from "$lib/components/keyframery/combobox"
  import { Input } from "$lib/components/keyframery/input"
  import { Stepper, StepperPanel } from "$lib/components/keyframery/stepper"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import CrmDatePicker from "./crm-date-picker.svelte"
  import { dealPath, dealsPath } from "./crm-deal-paths"
  import { closeDateError } from "./crm-fields"
  import StepperList from "./localized-stepper-list.svelte"
  import { dealLineName, fill } from "./crm-strings"
  import { amountMessages, asciiDigits, closeDateAt, parseUsd, today } from "./crm-values"
  import { iso, NOW, type DealLine } from "./data"
  import { count, date, money } from "./format"
  import { translate, useLanguage, useListAnnouncement, useT, type Message } from "./i18n"
  import { Choice, icon, LabelledField, pageStack, PageHeader } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, me, newId, useStore } from "./store.svelte"

  const steps = [
    { value: "details", label: "Deal details" },
    { value: "items", label: "Line items" },
    { value: "review", label: "Review" },
  ] as const satisfies readonly { value: string; label: Message }[]
  type Step = (typeof steps)[number]["value"]
  type Details = {
    name: string; companyId: string | null; contactId: string | null; ownerId: string | null
    stageId: string | null; closeDate: string | null; notes: string
  }
  type Errors = Partial<Record<keyof Details | "value" | "quantity" | "save", string>>

  const language = useLanguage()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  let activeMembers = $derived(store.state.team.filter((person) => person.status === "active"))
  let openStages = $derived(store.state.dealStages.filter((stage) => stage.kind === "open"))
  let details = $state<Details>(untrack(() => {
    const linked = store.state.contacts.find((person) => person.id === router.query.get("contact"))
    const preferred = router.query.get("company") ?? linked?.companyId
    const company = store.state.companies.find((record) => record.id === preferred)
    const stage = openStages.find((record) => record.id === router.query.get("stage")) ?? openStages[0]
    return {
      name: "", companyId: company?.id ?? null,
      contactId: company && linked?.companyId === company.id ? linked.id : null,
      ownerId: me(store.state)?.id ?? null, stageId: stage?.id ?? null, closeDate: null, notes: "",
    }
  }))
  let step = $state<Step>("details")
  let lines = $state.raw<DealLine[]>([])
  let quote = $state("")
  let planId = $state(untrack(() => store.state.plans[0]?.id ?? ""))
  let quantity = $state<string | null>(null)
  let quantityText = $derived(quantity ?? count(1, language()))
  const announcement = useListAnnouncement()
  const lineName = (line: { name: string; planId?: string }) => dealLineName(line, store.state.plans.find((record) => record.id === line.planId)?.name, t)
  let errors = $state<Errors>({})
  let form = $state<HTMLFormElement>()
  let submitted = false
  let heading = $derived(steps.map((entry) => ({ value: entry.value, label: t(entry.label) })))
  let company = $derived(store.state.companies.find((record) => record.id === details.companyId))
  let contacts = $derived(store.state.contacts.filter((person) => company && person.companyId === company.id))
  let contact = $derived(contacts.find((person) => person.id === details.contactId))
  let owner = $derived(activeMembers.find((person) => person.id === details.ownerId))
  let stage = $derived(openStages.find((record) => record.id === details.stageId))
  let plan = $derived(store.state.plans.find((record) => record.id === planId))
  let quoted = $derived(parseUsd(quote, language()))
  let value = $derived(lines.length ? lines.reduce((total, line) => total + line.price * line.quantity, 0) : quoted.cents ?? 0)
  let priced = $derived(Number.isSafeInteger(value) && value > 0)
  let index = $derived(steps.findIndex((entry) => entry.value === step))
  let companyOptions = $derived([...store.state.companies].sort((a, b) => a.name.localeCompare(b.name))
    .map((record) => ({ value: record.id, label: record.name })))
  let dealValue = $derived(priced ? money(value, language()) : "—")

  function update<K extends keyof Details>(key: K, next: Details[K]) {
    if (key === "companyId" && next !== details.companyId) details.contactId = null
    details[key] = next
    errors[key] = undefined
  }

  function validate(at: Step): Errors {
    const next: Errors = {}
    if (at === "details") {
      if (!details.name.trim()) next.name = t("Enter a deal name.")
      if (!company) next.companyId = t("Choose a company.")
      if (!owner) next.ownerId = t("Choose an active owner.")
      if (!stage) next.stageId = t("Choose an open stage.")
      const input = step === "details" ? form?.querySelector<HTMLInputElement>("[data-close-date] input") : null
      const error = closeDateError(details.closeDate, input, language())
      if (error) next.closeDate = t(error)
    }
    if (at === "items" && !priced) {
      next.value = t(!lines.length && quoted.error === "tooLarge" ? amountMessages.tooLarge : "Enter a quoted value greater than zero, or add a plan.")
    }
    return next
  }

  function show(target: Step) {
    if (step === target) return
    step = target
    void tick().then(() => { if (step === target) form?.querySelector<HTMLElement>(`[data-deal-step="${target}"]`)?.focus() })
  }

  function go(target: string) {
    const next = steps.findIndex((entry) => entry.value === target)
    if (next < 0) return false
    for (const entry of steps.slice(0, next >= index ? next : 0)) {
      const invalid = validate(entry.value)
      if (Object.keys(invalid).length) {
        show(entry.value)
        errors = invalid
        return false
      }
    }
    show(steps[next].value)
    errors = {}
    return true
  }

  function addPlan() {
    if (!plan) return
    const digits = asciiDigits(quantityText.trim())
    const quantityCount = Number(digits)
    if (!/^\d+$/.test(digits) || !Number.isSafeInteger(quantityCount) || quantityCount < 1) {
      errors.quantity = t("Enter a whole quantity greater than zero.")
      return
    }
    const existing = lines.find((line) => line.planId === plan?.id)
    const added = quantityCount * (existing?.price ?? plan.yearlyPrice)
    if (!Number.isSafeInteger(added + (lines.length ? value : 0))) {
      errors.quantity = t("This quantity makes the deal value too large.")
      return
    }
    lines = existing
      ? lines.map((line) => line.id === existing.id ? { ...line, quantity: line.quantity + quantityCount } : line)
      : [...lines, { id: newId("deal-line"), name: `${plan.name} annual plan`, planId: plan.id, quantity: quantityCount, price: plan.yearlyPrice }]
    quantity = null
    errors = {}
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (step !== "review") {
      go(steps[index + 1].value)
      return
    }
    if (submitted || !can(store.state, "crm:write") || !go("review") || !company || !owner || !stage || !details.closeDate) return
    try {
      submitted = true
      const deal = store.actions.createDeal({
        name: details.name.trim(), companyId: company.id, contactId: contact?.id, ownerId: owner.id,
        stageId: stage.id, probability: stage.probability, value, currency: "USD", notes: details.notes.trim(),
        createdAt: iso(Math.max(NOW, Date.now())), expectedCloseAt: closeDateAt(details.closeDate), lineItems: lines,
      })
      router.navigate(dealPath(deal.id))
    } catch (error) {
      submitted = false
      errors = { save: error instanceof Error ? error.message : t("Could not create the deal. Try again.") }
    }
  }
</script>

{#snippet reviewField(label: string, text: string | undefined, wide = false)}
  <div class={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
    <dt class="text-muted-foreground">{label}</dt>
    <dd class="mt-0.5 font-medium whitespace-pre-wrap wrap-anywhere" dir="auto">{text}</dd>
  </div>
{/snippet}

<div class={pageStack}>
  <PageHeader back={{ to: dealsPath, label: t("Deals") }} title={t("Create deal")}>
    {#snippet description()}<bdi>{t("Add an opportunity to the sales pipeline.")}</bdi>{/snippet}
  </PageHeader>
  <Stepper aria-label={t("Create deal")} steps={heading} value={step} class="gap-[var(--fd-section)]"
    onValueChange={(target, change) => { if (!go(target)) change.cancel() }}>
    <Card class="py-4">
      <CardContent>
        <StepperList class="rtl:[&_[data-slot=stepper-item]]:pr-0 rtl:[&_[data-slot=stepper-item]]:ps-3 rtl:[&_[data-slot=stepper-connector]]:right-[calc(var(--stepper-size,1.75rem)+10px)] rtl:[&_[data-slot=stepper-connector]]:left-2.5" />
      </CardContent>
    </Card>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_300px]">
      <Card class="min-w-0">
        <form bind:this={form} novalidate onsubmit={submit} class="flex flex-col gap-5">
          <div class="grid min-w-0 *:[grid-area:1/1]">
            <StepperPanel value="details" class="flex flex-col gap-4">
              <CardHeader>
                <CardTitle>{#snippet render({ props })}<h2 {...props} data-deal-step="details" tabindex="-1" class={`${props.class ?? ""} outline-none`}>{t("Deal details")}</h2>{/snippet}</CardTitle>
              </CardHeader>
              <CardContent class="grid gap-4 sm:grid-cols-2">
                <LabelledField label={t("Deal name")} name="name" error={errors.name} class="sm:col-span-2">
                  <Input value={details.name} onValueChange={(value) => update("name", value)} placeholder={t("e.g. Birchline clinic rollout")} dir="auto" />
                </LabelledField>
                <LabelledField label={t("Company")} error={errors.companyId}>
                  <Combobox announcement={announcement()} items={companyOptions} value={details.companyId} onValueChange={(value) => update("companyId", typeof value === "string" ? value : null)}>
                    <ComboboxControl class="w-full">
                      <ComboboxInput aria-label={t("Company")} aria-invalid={!!errors.companyId} placeholder={t("Search companies")} />
                      <ComboboxTrigger aria-label={t("Show companies")} />
                    </ComboboxControl>
                    <ComboboxContent><ComboboxEmpty>{t("No matching companies.")}</ComboboxEmpty><ComboboxList /></ComboboxContent>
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
                    options={openStages.map((record) => ({ value: record.id, label: translate(language(), record.name) }))} placeholder={t("Choose a stage")} />
                </LabelledField>
                <LabelledField label={t("Expected close date")} error={errors.closeDate}>
                  <div data-close-date="" class="contents">
                    <CrmDatePicker label={t("Expected close date")} min={today()} value={details.closeDate} onChange={(value) => update("closeDate", value)} />
                  </div>
                </LabelledField>
                <LabelledField label={t("Notes")} name="notes" class="sm:col-span-2">
                  <Textarea value={details.notes} oninput={(event) => update("notes", event.currentTarget.value)} placeholder={t("Add context for the sales team")} dir="auto" />
                </LabelledField>
              </CardContent>
            </StepperPanel>
            <StepperPanel value="items" class="flex flex-col gap-4">
              <CardHeader>
                <CardTitle>{#snippet render({ props })}<h2 {...props} data-deal-step="items" tabindex="-1" class={`${props.class ?? ""} outline-none`}>{t("Line items")}</h2>{/snippet}</CardTitle>
                <CardDescription>{t("Add annual plans or enter a quoted value.")}</CardDescription>
              </CardHeader>
              <CardContent class="flex flex-col gap-4">
                {#if lines.length}
                  <ul class="divide-y divide-border border-y border-border" aria-label={t("Added plans")}>
                    {#each lines as line (line.id)}
                      <li class="flex items-center gap-2.5 py-2.5">
                        <div class="min-w-0 flex-1">
                          <p class="text-[13px] font-medium">{lineName(line)}</p>
                          <p class="text-[12px] text-muted-foreground" dir="auto">{count(line.quantity, language())} × {money(line.price, language())}</p>
                        </div>
                        <bdi class="text-[13px] font-medium tabular-nums">{money(line.price * line.quantity, language())}</bdi>
                        <Button type="button" size="icon" variant="ghost" aria-label={fill(t("Remove {item}"), { item: lineName(line) })}
                          onclick={() => { lines = lines.filter((item) => item.id !== line.id) }}><Trash2 {...icon} /></Button>
                      </li>
                    {/each}
                  </ul>
                {/if}
                {#if store.state.plans.length}
                  <div class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto]">
                    <LabelledField label={t("Annual plan")} class="col-span-2 sm:col-span-1">
                      <Choice label={t("Annual plan")} value={planId} onChange={(value) => { planId = value }}
                        options={store.state.plans.map((record) => ({ value: record.id, label: `${record.name} · ${money(record.yearlyPrice, language())}` }))} />
                    </LabelledField>
                    <LabelledField label={t("Quantity")} name="quantity" error={errors.quantity}>
                      <Input dir="ltr" inputmode="numeric" value={quantityText} onValueChange={(value) => { quantity = value; errors = {} }}
                        onkeydown={(event) => { if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); addPlan() } }} />
                    </LabelledField>
                    <Button type="button" disabled={!plan} onclick={addPlan}><Plus {...icon} />{t("Add plan")}</Button>
                  </div>
                {/if}
                {#if !lines.length}
                  <LabelledField label={t("Quoted value (USD)")} name="value" error={errors.value}>
                    <Input dir="ltr" inputmode="decimal" placeholder={t("0.00")} value={quote} onValueChange={(value) => { quote = value; errors = {} }} class="sm:max-w-48" />
                  </LabelledField>
                {:else if errors.value}
                  <p role="alert" class="text-[13px] text-destructive">{errors.value}</p>
                {/if}
              </CardContent>
            </StepperPanel>
            <StepperPanel value="review" class="flex flex-col gap-4">
              <CardHeader>
                <CardTitle>{#snippet render({ props })}<h2 {...props} data-deal-step="review" tabindex="-1" class={`${props.class ?? ""} outline-none`}>{t("Review deal")}</h2>{/snippet}</CardTitle>
                <CardDescription>{t("Check the opportunity before adding it to the pipeline.")}</CardDescription>
              </CardHeader>
              <CardContent class="flex flex-col gap-4">
                <dl class="grid gap-x-5 gap-y-3 text-[13px] sm:grid-cols-2">
                  {@render reviewField(t("Deal name"), details.name.trim())}
                  {@render reviewField(t("Company"), company?.name)}
                  {@render reviewField(t("Contact"), contact?.name ?? t("No contact"))}
                  {@render reviewField(t("Owner"), owner?.name)}
                  {@render reviewField(t("Stage"), stage && translate(language(), stage.name))}
                  {@render reviewField(t("Expected close date"), details.closeDate ? date(details.closeDate, language()) : undefined)}
                  {#if details.notes.trim()}{@render reviewField(t("Notes"), details.notes.trim(), true)}{/if}
                </dl>
                {#if lines.length}
                  <ul aria-label={t("Line items")} class="divide-y divide-border border-y border-border text-[13px]">
                    {#each lines as line (line.id)}
                      <li class="flex items-baseline justify-between gap-2.5 py-2.5">
                        <span>{line.name} <span class="text-muted-foreground">× {count(line.quantity, language())}</span></span>
                        <bdi class="shrink-0 font-medium tabular-nums">{money(line.price * line.quantity, language())}</bdi>
                      </li>
                    {/each}
                  </ul>
                {/if}
                {#if errors.save}<p role="alert" class="text-[13px] text-destructive">{errors.save}</p>{/if}
              </CardContent>
            </StepperPanel>
          </div>
          <CardFooter class="justify-between border-t border-border pt-4">
            {#if index === 0}<LinkButton variant="ghost" link={linkProps(router, dealsPath)}>{t("Cancel")}</LinkButton>
            {:else}<Button type="button" variant="ghost" onclick={() => go(steps[index - 1].value)}>{t("Back")}</Button>{/if}
            <Button type="submit" variant="primary">
              {#if step === "review"}{t("Create deal")} <bdi class="tabular-nums">{dealValue}</bdi>{:else}{t("Continue")}{/if}
            </Button>
          </CardFooter>
        </form>
      </Card>
      <Card>
        {#snippet render({ props, state, children })}<aside {...props}>{@render children?.(state)}</aside>{/snippet}
        <CardHeader>
          <CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Deal value")}</h2>{/snippet}</CardTitle>
          <bdi class="text-[24px] leading-tight font-semibold tracking-tight tabular-nums" dir="ltr">{dealValue}</bdi>
        </CardHeader>
        {#if stage}
          <CardContent class="border-t border-border pt-4 text-[13px]">
            <dl class="grid gap-2">
              <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{t("Stage")}</dt><dd>{translate(language(), stage.name)}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{t("Win probability")}</dt><dd class="tabular-nums">{fill(t("{number}%"), { number: count(stage.probability, language()) })}</dd></div>
            </dl>
          </CardContent>
        {/if}
      </Card>
    </div>
  </Stepper>
</div>
