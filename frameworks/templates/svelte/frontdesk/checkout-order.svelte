<script lang="ts">
  import { Check, CreditCard } from "@lucide/svelte"
  import {
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"

  import { isEmail } from "./auth-service"
  import { asciiDigits } from "./crm-values"
  import type { Plan } from "./data/billing"
  import { NOW } from "./data/shared"
  import { count, money } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, LabelledField } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { plan, interval, pricingPath, publicPage }: {
    plan: Plan
    interval: "monthly" | "yearly"
    pricingPath: string
    publicPage: boolean
  } = $props()

  const language = useLanguage()
  const t = useT()
  const { actions } = useStore()
  const router = useRouter()
  const testCard = { email: "jamie@northside.example", company: "Northside Clinic", holder: "Jamie Morgan", number: "4242 4242 4242 4242", expiry: "08/29", cvc: "123" }
  type CardDraft = typeof testCard
  const emptyCard: CardDraft = { email: "", company: "", holder: "", number: "", expiry: "", cvc: "" }

  let draft = $state({ ...emptyCard })
  let errors = $state<Partial<CardDraft>>({})
  let reviewing = $state(false)
  let order = $state<{ receiptId?: string } | null>(null)
  let failure = $state(false)
  let statusHeading = $state<HTMLHeadingElement>()
  let total = $derived(interval === "yearly" ? plan.yearlyPrice : plan.price)
  let subtotal = $derived(interval === "yearly" ? plan.price * 12 : plan.price)
  let amount = $derived(money(total, language()))
  let cycle = $derived(t(interval === "yearly" ? "Yearly" : "Monthly"))
  const fields = [
    { key: "email", label: "Billing email", placeholder: "you@clinic.example", length: 254 },
    { key: "company", label: "Clinic or company", placeholder: "Northside Clinic", length: 120 },
    { key: "holder", label: "Name on card", placeholder: "Jamie Morgan", length: 80 },
    { key: "number", label: "Card number", placeholder: "4242 4242 4242 4242", length: 23 },
    { key: "expiry", label: "Expiry", placeholder: "MM/YY", length: 7 },
    { key: "cvc", label: "Security code", placeholder: "123", length: 4 },
  ] as const

  $effect(() => {
    if (order) statusHeading?.focus({ preventScroll: true })
  })

  function fillTestCard() {
    draft = { ...testCard }
    errors = {}
    failure = false
  }

  function update(key: keyof CardDraft, value: string) {
    /* Arabic-Indic and Persian digits read as the same numbers. */
    if (key === "number" || key === "expiry" || key === "cvc") value = asciiDigits(value)
    if (key === "expiry") {
      const digits = value.replace(/\D/g, "").slice(0, 4)
      value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
    }
    draft[key] = value
    delete errors[key]
  }

  function confirm() {
    try {
      const receipt = publicPage ? undefined : actions.checkoutPlan(plan.id, interval)
      order = { receiptId: receipt?.id }
      draft = { ...emptyCard }
    } catch {
      failure = true
    } finally {
      reviewing = false
    }
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    const expiry = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(asciiDigits(draft.expiry).trim())
    const next: Partial<CardDraft> = {}
    if (!isEmail(draft.email)) next.email = t("Enter a valid email address.")
    if (!draft.company.trim()) next.company = t("Enter your clinic or company name.")
    if (!draft.holder.trim()) next.holder = t("Enter a name for the test card.")
    if (asciiDigits(draft.number).replace(/[ -]/g, "") !== "4242424242424242") next.number = t("Use the demo card number or fill the test card above.")
    if (!expiry || Date.UTC(2000 + Number(expiry[2]), Number(expiry[1])) <= NOW) next.expiry = t("Enter a future date as MM/YY.")
    if (!/^\d{3,4}$/.test(asciiDigits(draft.cvc).trim())) next.cvc = t("Enter three or four digits.")
    errors = next
    failure = false
    const firstInvalid = Object.keys(next)[0]
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[data-checkout-field="${firstInvalid}"]`)?.focus()
      return
    }
    if (publicPage) confirm()
    else reviewing = true
  }
</script>

<div class="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-5">
  <Card class="min-w-0 gap-4 [--card-face:var(--muted)] lg:col-start-2 lg:row-start-1">
    {#snippet render({ props, state, children })}
      <aside {...props} aria-labelledby="fd-order-summary">{@render children?.(state)}</aside>
    {/snippet}
    <CardHeader>
      <CardTitle class="text-base">
        {#snippet render({ props })}<h2 {...props} id="fd-order-summary">{t("Order summary")}</h2>{/snippet}
      </CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <dl class="flex flex-col gap-2">
        <div class="flex items-baseline justify-between gap-3">
          <dt class="font-semibold">{t("{name} plan").replace("{name}", plan.name)}</dt>
          <dd class="text-muted-foreground">{cycle}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-3">
          <dt class="font-normal text-muted-foreground">{t("Team seats")}</dt>
          <dd><bdi>{count(plan.seats, language())}</bdi></dd>
        </div>
        <div class="flex items-baseline justify-between gap-3 border-t border-border pt-3">
          <dt class="font-normal text-muted-foreground">{t("Subtotal")}</dt>
          <dd><bdi class="tabular-nums">{money(subtotal, language())}</bdi></dd>
        </div>
        {#if subtotal > total}
          <div class="flex items-baseline justify-between gap-3">
            <dt class="font-normal text-muted-foreground">{t("Yearly billing: two months free")}</dt>
            <dd><bdi class="tabular-nums">−{money(subtotal - total, language())}</bdi></dd>
          </div>
        {/if}
        <div class="flex items-baseline justify-between gap-3">
          <dt class="font-normal text-muted-foreground">{t("Tax (not charged in the demo)")}</dt>
          <dd><bdi class="tabular-nums">{money(0, language())}</bdi></dd>
        </div>
        <div class="flex items-baseline justify-between gap-3 border-t border-border pt-4">
          <dt class="font-semibold">{t("Total today")}</dt>
          <dd class="flex flex-wrap items-baseline justify-end gap-x-1.5">
            <span class="text-[11px] font-medium text-muted-foreground">{t("USD")}</span>
            <bdi class="text-[21px] font-semibold tracking-tight tabular-nums">{amount}</bdi>
          </dd>
        </div>
      </dl>
      {#if !order}<InlineLink class="self-start" to={pricingPath}>{t("Change plan")}</InlineLink>{/if}
    </CardContent>
  </Card>

  {#if order}
    <Card class="min-w-0 gap-4 lg:col-start-1 lg:row-start-1">
      <CardHeader class="gap-2">
        <span class="grid size-9 place-items-center rounded-[10px] bg-[#e5f2ec] text-[#235d4c] dark:bg-[#203c32] dark:text-[#b7dccc]"><Check {...icon} /></span>
        <CardTitle class="text-lg outline-none">
          {#snippet render({ props })}<h2 {...props} tabindex="-1" bind:this={statusHeading}>{t("Demo payment confirmed")}</h2>{/snippet}
        </CardTitle>
        <CardDescription>{t("Your test payment is complete. No charge was made.")}</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        {#if order.receiptId}
          <div class="flex flex-col gap-1">
            <p class="text-muted-foreground">{t("Your workspace plan is updated and a demo receipt is in billing history.")}</p>
            <bdi class="w-fit font-mono text-xs font-medium break-all">{order.receiptId}</bdi>
          </div>
        {/if}
        <LinkButton class="self-start" variant="primary" link={linkProps(router, publicPage ? pricingPath : "/settings/billing")}>
          {t(publicPage ? "Compare plans" : "View billing history")}
        </LinkButton>
      </CardContent>
    </Card>
  {:else}
    <Card class="min-w-0 lg:col-start-1 lg:row-start-1">
      <form method="post" novalidate onsubmit={submit} class="flex flex-col gap-[inherit]">
        <CardHeader class="gap-2">
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <CardTitle class="flex items-center gap-2 text-base">
              {#snippet render({ props })}<h2 {...props}><CreditCard {...icon} />{t("Payment details")}</h2>{/snippet}
            </CardTitle>
            <Button type="button" size="sm" onclick={fillTestCard}>{t("Fill test card")}</Button>
          </div>
          <CardDescription>{t("Use the test card to preview checkout. No charge will be made.")}</CardDescription>
        </CardHeader>
        <CardContent class="grid grid-cols-2 gap-x-4 gap-y-4">
          {#each fields as { key, label, placeholder, length } (key)}
            <LabelledField label={t(label)} error={errors[key]} class={key === "holder" || key === "number" ? "col-span-2" : key === "email" || key === "company" ? "col-span-2 sm:col-span-1" : undefined}>
              <Input data-checkout-field={key} dir={key === "holder" || key === "company" ? "auto" : "ltr"}
                type={key === "email" ? "email" : "text"} inputmode={key === "email" ? "email" : key === "holder" || key === "company" ? "text" : "numeric"}
                autocomplete={key === "email" ? "email" : key === "company" ? "organization" : "off"} required
                class={key === "number" || key === "expiry" || key === "cvc" ? "text-start tabular-nums" : undefined}
                placeholder={key === "expiry" ? t("MM/YY") : placeholder} maxlength={length} value={draft[key]} oninput={(event) => update(key, event.currentTarget.value)} />
            </LabelledField>
          {/each}
          {#if failure}<p role="alert" class="col-span-2 text-sm text-destructive">{t("Checkout could not be completed. Review your plan and try again.")}</p>{/if}
          <Button class="col-span-2 mt-1" type="submit" size="lg" variant="primary">{t(publicPage ? "Confirm demo payment" : "Review order")}</Button>
        </CardContent>
      </form>
    </Card>
  {/if}
</div>

{#if !publicPage}
  <AlertDialog open={reviewing} onOpenChange={(open) => { reviewing = open }}>
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{t("Confirm demo payment")}</AlertDialogTitle>
        <AlertDialogDescription>
          {t("Confirm the {plan} plan and add a demo receipt for {amount} to billing history.").replace("{plan}", plan.name).replace("{amount}", amount)}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
        <AlertDialogClose variant="primary" data-agent-confirm={`Changes the workspace plan to ${plan.name} with ${interval} billing and records a demo receipt`} onclick={confirm}>
          {t("Confirm demo payment")}
        </AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
{/if}
