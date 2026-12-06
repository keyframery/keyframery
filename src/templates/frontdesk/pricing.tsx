"use client"

import { ArrowRight, Check, Minus } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { CheckoutPage } from "./checkout"
import { FaqAnswers } from "./faq"
import { plans as samplePlans, type Plan } from "./data/billing"
import { count, money, moneyWhole } from "./format"
import { translate, useLanguage, useT } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, useStore } from "./store"

export const pricingRoutes: RouteDef[] = [
  { pattern: "/pricing", title: "Pricing", render: () => <PricingPage /> },
  { pattern: "/checkout", title: "Checkout", permission: "billing:write", render: () => <CheckoutPage /> },
]

const inherits = "Everything in "

function includedFeatures(plan: Plan, plans: Plan[], visited = new Set<string>()): Set<string> {
  if (visited.has(plan.id)) return new Set()
  visited.add(plan.id)
  const features = new Set<string>()
  for (const label of plan.features) {
    const parent = label.startsWith(inherits) && plans.find(({ name }) => name === label.slice(inherits.length))
    if (parent) {
      for (const feature of includedFeatures(parent, plans, visited)) features.add(feature)
    } else {
      features.add(label)
    }
  }
  return features
}

export function PricingPage({ publicPage = false }: { publicPage?: boolean }) {
  const readerLanguage = useLanguage()
  const t = useT()
  const language = useLanguage()
  const router = useRouter()
  const { state } = useStore()
  const plans = publicPage ? samplePlans : state.plans
  const selectedInterval = router.query.get("interval")
  const interval = selectedInterval === "yearly" || selectedInterval === "monthly"
    ? selectedInterval
    : publicPage ? "monthly" : state.workspacePlanInterval
  const yearly = interval === "yearly"
  const canCheckout = publicPage || can(state, "billing:write")
  const checkoutPath = publicPage ? "/front/checkout" : "/checkout"
  const planDescription = publicPage
    ? t("Compare scheduling plans for a single clinic, a growing practice or a care network.")
    : t("Compare plans and choose the right capacity for your workspace.")
  const hasSavings = plans.length > 0 && plans.every((plan) => plan.yearlyPrice === 10 * plan.price)
  const cycle = (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <SegmentedControl
        aria-label={t("Billing cycle")}
        className={publicPage ? "[--segmented-control-height:2rem]" : undefined}
        value={interval}
        onValueChange={(value) => {
          if (value === "monthly" || value === "yearly") router.setQuery({ interval: value }, { replace: false })
        }}
      >
        <SegmentedControlItem value="monthly">{t("Monthly")}</SegmentedControlItem>
        <SegmentedControlItem value="yearly">{t("Yearly")}</SegmentedControlItem>
      </SegmentedControl>
      {hasSavings && <p className="text-xs font-medium text-muted-foreground">{t("Save two months with yearly billing")}</p>}
    </div>
  )

  return (
    <div className={publicPage ? "flex flex-col gap-8 sm:gap-11" : pageStack}>
      {publicPage ? (
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <h1 data-page-heading tabIndex={-1} className="text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.045em] outline-none">
              {t("Clinic scheduling plans")}
            </h1>
            <p className="mt-3 max-w-[49ch] text-[15px] leading-6 text-muted-foreground">{planDescription}</p>
          </div>
          {cycle}
        </header>
      ) : <PageHeader title={t("Pricing")} description={planDescription} actions={cycle} />}

      <div className={cn("grid grid-cols-1 gap-4 md:grid-cols-3", publicPage && "sm:[--card-padding:1.5rem]")}>
        {plans.map((plan) => {
          const currentPlan = !publicPage && plan.id === state.workspacePlanId
          const currentCycle = currentPlan && interval === state.workspacePlanInterval
          const canFit = publicPage || plan.seats >= state.team.length
          const highlighted = publicPage ? plan.id === "growth" : currentPlan
          const amount = yearly ? plan.yearlyPrice : plan.price
          const formatted = amount % 100 === 0 ? moneyWhole(amount, readerLanguage) : money(amount, readerLanguage)
          const [before, after] = t(yearly ? "{amount} per year" : "{amount} per month").split("{amount}")
          const target = `${checkoutPath}?${new URLSearchParams({ plan: plan.id, interval })}`
          return (
            <Card
              key={plan.id}
              className={cn(
                "min-w-0 gap-5 border",
                highlighted
                  ? "border-[#9abeb2] [--card-face:#f3f8f6] dark:border-[#41695d] dark:[--card-face:#192521]"
                  : "border-transparent",
              )}
            >
              <CardHeader>
                <div className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1">
                  <CardTitle render={<h2 />} className="text-[17px]">{plan.name}</CardTitle>
                  {currentPlan && <Badge variant="outline">{t("Current plan")}</Badge>}
                </div>
                <CardDescription className="md:min-h-10">
                  {translate(language, plan.description)}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <div className="flex flex-wrap items-baseline gap-x-1.5 text-muted-foreground">
                  {before && <span>{before}</span>}
                  <bdi className="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">{formatted}</bdi>
                  {after && <span>{after.trim()}</span>}
                </div>
                <p className="border-t border-border pt-4 text-[13px] font-medium">
                  {t("{count} team seats").replace("{count}", count(plan.seats, readerLanguage))}
                </p>
                <ul className="flex flex-col gap-2.5 text-[13px]">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 leading-5">
                      <Check {...icon} className="mt-0.5 shrink-0 text-[#3c6c5d] dark:text-[#a4cbbb]" />
                      <span>{translate(language, feature)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              {canCheckout && (
                <CardFooter className="flex-col items-stretch gap-2">
                  {canFit && !currentCycle ? (
                    <Button variant={highlighted ? "primary" : "default"} size={publicPage ? "lg" : "md"} render={<a {...linkProps(router, target)} />}>
                      {t("Choose {plan}").replace("{plan}", plan.name)}
                      <ArrowRight {...icon} className="rtl:-scale-x-100" />
                    </Button>
                  ) : (
                    <Button type="button" disabled>{t(canFit ? "Current plan" : "Your team needs more seats.")}</Button>
                  )}
                </CardFooter>
              )}
            </Card>
          )
        })}
      </div>

      {plans.length > 0 && <PlanComparison plans={plans} />}
      {publicPage && (
        <section aria-labelledby="fd-pricing-questions" className="grid gap-4 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-12">
          <div className="flex flex-col items-start gap-2">
            <h2 id="fd-pricing-questions" className="text-lg font-semibold tracking-tight">{t("Billing questions")}</h2>
            <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground">{t("What clinics ask before they choose a plan. Anything else is answered in the help center.")}</p>
            <InlineLink to="/front/help-center" className="text-[13px]">{t("Browse the help center")}</InlineLink>
          </div>
          <FaqAnswers questions={state.faqs.filter(({ categoryId }) => categoryId === "account-billing")} />
        </section>
      )}
      {!publicPage && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border px-4 py-3 text-[13px] sm:px-5">
          <span className="text-muted-foreground">{t("Have a question about your plan?")}</span>
          <InlineLink to="/faq">{t("FAQ")}</InlineLink>
        </div>
      )}
    </div>
  )
}

function PlanComparison({ plans }: { plans: Plan[] }) {
  const readerLanguage = useLanguage()
  const t = useT()
  const language = useLanguage()
  const byPlan = plans.map((plan) => includedFeatures(plan, plans))
  const features = [...new Set(byPlan.flatMap((items) => [...items]))]
  const headerClass = "h-10 px-2 text-center whitespace-normal wrap-anywhere sm:px-4"
  const labelClass = "h-10 px-2 text-start whitespace-normal sm:px-4"

  return (
    <section aria-labelledby="fd-plan-comparison">
      <h2 id="fd-plan-comparison" className="mb-3 text-lg font-semibold tracking-tight">{t("Compare plans")}</h2>
      <Card className="min-w-0 gap-0 overflow-hidden p-0">
        <Table aria-labelledby="fd-plan-comparison" className="table-fixed max-sm:text-xs">
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead scope="col" className={cn(labelClass, "w-[43%] sm:w-[40%]")}>{t("Feature")}</TableHead>
              {plans.map(({ id, name }) => <TableHead key={id} scope="col" className={headerClass}>{name}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableHead scope="row" className={cn(labelClass, "font-normal text-foreground")}>{t("Team seats")}</TableHead>
              {plans.map(({ id, seats }) => <TableCell key={id} className="px-1 text-center"><bdi>{count(seats, readerLanguage)}</bdi></TableCell>)}
            </TableRow>
            <TableRow>
              <TableHead scope="row" className={cn(labelClass, "font-normal text-foreground")}>{t("Storage allowance")}</TableHead>
              {plans.map(({ id, storageGb }) => <TableCell key={id} className="px-1 text-center whitespace-normal">{t("{amount} GB").replace("{amount}", count(storageGb, readerLanguage))}</TableCell>)}
            </TableRow>
            {features.map((feature) => (
              <TableRow key={feature}>
                <TableHead scope="row" className={cn(labelClass, "font-normal text-foreground")}>
                  {translate(language, feature)}
                </TableHead>
                {plans.map(({ id }, index) => {
                  const included = byPlan[index].has(feature)
                  return (
                    <TableCell key={id} className="px-1 text-center">
                      {included ? <Check {...icon} className="mx-auto text-[#3c6c5d] dark:text-[#a4cbbb]" /> : <Minus {...icon} className="mx-auto text-muted-foreground" />}
                      <span className="sr-only">{t(included ? "Included" : "Unavailable")}</span>
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}
