"use client"

import { ArrowLeft, Check, CreditCard } from "lucide-react"
import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

import { plans as samplePlans, workspacePlanId } from "./data/billing"
import { NOW } from "./data/shared"
import { count, money } from "./format"
import { isEmail } from "./auth-service"
import { asciiDigits } from "./crm-values"
import { useLanguage, useT } from "./i18n"
import { icon, InlineLink, LabelledField, PageHeader, pageStack } from "./kit"
import { linkProps, useRouter } from "./router"
import { useStore } from "./store"

const testCard = { email: "jamie@northside.example", company: "Northside Clinic", holder: "Jamie Morgan", number: "4242 4242 4242 4242", expiry: "08/29", cvc: "123" }
type CardDraft = typeof testCard
const emptyCard: CardDraft = { email: "", company: "", holder: "", number: "", expiry: "", cvc: "" }

export function CheckoutPage({ publicPage = false }: { publicPage?: boolean }) {
  const t = useT()
  const router = useRouter()
  const { state } = useStore()
  const plans = publicPage ? samplePlans : state.plans
  const requestedPlan = router.query.get("plan")
  const plan = plans.find(({ id }) => id === (requestedPlan ?? (publicPage ? workspacePlanId : state.workspacePlanId)))
  const requestedInterval = router.query.get("interval")
  const interval = requestedInterval === "yearly" || requestedInterval === "monthly"
    ? requestedInterval
    : publicPage ? "monthly" : state.workspacePlanInterval
  const pricingPath = `${publicPage ? "/front/pricing" : "/pricing"}?interval=${interval}`
  const description = t("Review your plan and try a test payment.")
  const back = { to: pricingPath, label: t("Pricing") }
  const available = publicPage || (plan && plan.seats >= state.team.length)

  return (
    <div className={publicPage ? "mx-auto flex w-full max-w-[960px] flex-col gap-6 sm:gap-8" : pageStack}>
      {publicPage ? (
        <header>
          <Button variant="ghost" size="sm" className="-ms-2 mb-2" render={<a {...linkProps(router, back.to)} />}>
            <ArrowLeft {...icon} className="rtl:-scale-x-100" />{back.label}
          </Button>
          <h1 data-page-heading tabIndex={-1} className="text-[clamp(2rem,5vw,3rem)] leading-tight font-semibold tracking-[-0.045em] outline-none">{t("Checkout")}</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">{description}</p>
        </header>
      ) : <PageHeader title={t("Checkout")} description={description} back={back} />}

      {plan && available ? (
        <CheckoutOrder
          key={`${plan.id}/${interval}`}
          plan={plan}
          interval={interval}
          pricingPath={pricingPath}
          publicPage={publicPage}
        />
      ) : (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <p>{t(plan ? "This plan does not have enough seats for your team." : "This plan is unavailable. Choose another plan to continue.")}</p>
            <Button render={<a {...linkProps(router, pricingPath)} />}>{t("Compare plans")}</Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function CheckoutOrder({ plan, interval, pricingPath, publicPage }: {
  plan: typeof samplePlans[number]
  interval: "monthly" | "yearly"
  pricingPath: string
  publicPage: boolean
}) {
  const readerLanguage = useLanguage()
  const t = useT()
  const { actions } = useStore()
  const router = useRouter()
  const [draft, setDraft] = React.useState<CardDraft>(emptyCard)
  const [errors, setErrors] = React.useState<Partial<CardDraft>>({})
  const [reviewing, setReviewing] = React.useState(false)
  const [order, setOrder] = React.useState<{ receiptId?: string } | null>(null)
  const [failure, setFailure] = React.useState(false)
  const statusHeading = React.useRef<HTMLHeadingElement>(null)
  const total = interval === "yearly" ? plan.yearlyPrice : plan.price
  const subtotal = interval === "yearly" ? plan.price * 12 : plan.price
  const amount = money(total, readerLanguage)
  const cycle = t(interval === "yearly" ? "Yearly" : "Monthly")

  React.useEffect(() => {
    if (order) statusHeading.current?.focus({ preventScroll: true })
  }, [order])

  function confirm() {
    try {
      const receipt = publicPage ? undefined : actions.checkoutPlan(plan.id, interval)
      setOrder({ receiptId: receipt?.id })
      setDraft(emptyCard)
    } catch {
      setFailure(true)
    } finally {
      setReviewing(false)
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const expiry = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(asciiDigits(draft.expiry).trim())
    const next: Partial<CardDraft> = {}
    if (!isEmail(draft.email)) next.email = t("Enter a valid email address.")
    if (!draft.company.trim()) next.company = t("Enter your clinic or company name.")
    if (!draft.holder.trim()) next.holder = t("Enter a name for the test card.")
    if (asciiDigits(draft.number).replace(/[ -]/g, "") !== "4242424242424242") next.number = t("Use the demo card number or fill the test card above.")
    if (!expiry || Date.UTC(2000 + Number(expiry[2]), Number(expiry[1])) <= NOW) next.expiry = t("Enter a future date as MM/YY.")
    if (!/^\d{3,4}$/.test(asciiDigits(draft.cvc).trim())) next.cvc = t("Enter three or four digits.")
    setErrors(next)
    setFailure(false)
    const firstInvalid = Object.keys(next)[0]
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[data-checkout-field="${firstInvalid}"]`)?.focus()
      return
    }
    if (publicPage) confirm()
    else setReviewing(true)
  }

  const fields = [
    { key: "email", label: t("Billing email"), placeholder: "you@clinic.example", length: 254 },
    { key: "company", label: t("Clinic or company"), placeholder: "Northside Clinic", length: 120 },
    { key: "holder", label: t("Name on card"), placeholder: "Jamie Morgan", length: 80 },
    { key: "number", label: t("Card number"), placeholder: "4242 4242 4242 4242", length: 23 },
    { key: "expiry", label: t("Expiry"), placeholder: t("MM/YY"), length: 7 },
    { key: "cvc", label: t("Security code"), placeholder: "123", length: 4 },
  ] as const

  return (
    <>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-5">
        <Card render={<aside aria-labelledby="fd-order-summary" />} className="min-w-0 gap-4 [--card-face:var(--muted)] lg:col-start-2 lg:row-start-1">
          <CardHeader>
            <CardTitle render={<h2 id="fd-order-summary" />} className="text-base">{t("Order summary")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="font-semibold">{t("{name} plan").replace("{name}", plan.name)}</dt>
                <dd className="text-muted-foreground">{cycle}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="font-normal text-muted-foreground">{t("Team seats")}</dt>
                <dd><bdi>{count(plan.seats, readerLanguage)}</bdi></dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
                <dt className="font-normal text-muted-foreground">{t("Subtotal")}</dt>
                <dd><bdi className="tabular-nums">{money(subtotal, readerLanguage)}</bdi></dd>
              </div>
              {subtotal > total && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-normal text-muted-foreground">{t("Yearly billing: two months free")}</dt>
                  <dd><bdi className="tabular-nums">−{money(subtotal - total, readerLanguage)}</bdi></dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-3">
                <dt className="font-normal text-muted-foreground">{t("Tax (not charged in the demo)")}</dt>
                <dd><bdi className="tabular-nums">{money(0, readerLanguage)}</bdi></dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-border pt-4">
                <dt className="font-semibold">{t("Total today")}</dt>
                <dd className="flex flex-wrap items-baseline justify-end gap-x-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground">{t("USD")}</span>
                  <bdi className="text-[21px] font-semibold tracking-tight tabular-nums">{amount}</bdi>
                </dd>
              </div>
            </dl>
            {!order && <InlineLink className="self-start" to={pricingPath}>{t("Change plan")}</InlineLink>}
          </CardContent>
        </Card>

        {order ? (
          <Card className="min-w-0 gap-4 lg:col-start-1 lg:row-start-1">
            <CardHeader className="gap-2">
              <span className="grid size-9 place-items-center rounded-[10px] bg-[#e5f2ec] text-[#235d4c] dark:bg-[#203c32] dark:text-[#b7dccc]"><Check {...icon} /></span>
              <CardTitle render={<h2 tabIndex={-1} ref={statusHeading} />} className="text-lg outline-none">
                {t("Demo payment confirmed")}
              </CardTitle>
              <CardDescription>{t("Your test payment is complete. No charge was made.")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {order.receiptId && (
                <div className="flex flex-col gap-1">
                  <p className="text-muted-foreground">{t("Your workspace plan is updated and a demo receipt is in billing history.")}</p>
                  <bdi className="w-fit font-mono text-xs font-medium break-all">{order.receiptId}</bdi>
                </div>
              )}
              <Button className="self-start" variant="primary" render={<a {...linkProps(router, publicPage ? pricingPath : "/settings/billing")} />}>
                {t(publicPage ? "Compare plans" : "View billing history")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="min-w-0 lg:col-start-1 lg:row-start-1">
            <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-[inherit]">
              <CardHeader className="gap-2">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <CardTitle render={<h2 />} className="flex items-center gap-2 text-base"><CreditCard {...icon} />{t("Payment details")}</CardTitle>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => { setDraft(testCard); setErrors({}); setFailure(false) }}
                  >
                    {t("Fill test card")}
                  </Button>
                </div>
                <CardDescription>{t("Use the test card to preview checkout. No charge will be made.")}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-x-4 gap-y-4">
                {fields.map(({ key, label, placeholder, length }) => (
                  <LabelledField key={key} label={label} error={errors[key]} className={key === "holder" || key === "number" ? "col-span-2" : key === "email" || key === "company" ? "col-span-2 sm:col-span-1" : undefined}>
                    <Input
                      data-checkout-field={key}
                      dir={key === "holder" || key === "company" ? "auto" : "ltr"}
                      type={key === "email" ? "email" : "text"}
                      inputMode={key === "email" ? "email" : key === "holder" || key === "company" ? "text" : "numeric"}
                      autoComplete={key === "email" ? "email" : key === "company" ? "organization" : "off"}
                      required
                      className={key === "number" || key === "expiry" || key === "cvc" ? "text-start tabular-nums" : undefined}
                      placeholder={placeholder}
                      maxLength={length}
                      value={draft[key]}
                      onChange={(event) => {
                        let value = event.target.value
                        /* Arabic-Indic and Persian digits read as the same numbers. */
                        if (key === "number" || key === "expiry" || key === "cvc") value = asciiDigits(value)
                        if (key === "expiry") {
                          const digits = value.replace(/\D/g, "").slice(0, 4)
                          value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
                        }
                        setDraft((current) => ({ ...current, [key]: value }))
                        setErrors((current) => ({ ...current, [key]: undefined }))
                      }}
                    />
                  </LabelledField>
                ))}
                {failure && <p role="alert" className="col-span-2 text-sm text-destructive">{t("Checkout could not be completed. Review your plan and try again.")}</p>}
                <Button className="col-span-2 mt-1" type="submit" size="lg" variant="primary">
                  {t(publicPage ? "Confirm demo payment" : "Review order")}
                </Button>
              </CardContent>
            </form>
          </Card>
        )}
      </div>
      {!publicPage && (
        <AlertDialog open={reviewing} onOpenChange={setReviewing}>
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
              <AlertDialogClose variant="primary" data-agent-confirm={`Changes the workspace plan to ${plan.name} with ${interval} billing and records a demo receipt`} onClick={confirm}>
                {t("Confirm demo payment")}
              </AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}
