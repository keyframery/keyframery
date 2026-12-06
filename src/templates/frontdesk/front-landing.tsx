"use client"

import { ArrowRight, ArrowUpRight } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

import { articles, plans } from "./data"
import { count, localeForLanguage, moneyWhole } from "./format"
import { BookingShot, DayViewShot, IntakeShot, LocationsShot, ReminderShot } from "./front-shots"
import { translate, useLanguage, useT, type Message } from "./i18n"
import { icon } from "./kit"
import { linkProps, useRouter } from "./router"

const features: { id: string; title: Message; copy: Message; shot: () => ReactNode }[] = [
  { id: "booking", title: "Online booking that fills the right slots", copy: "Patients choose a visit type, a clinician and a time that is really free. Buffers, visit lengths and opening hours are applied for them.", shot: () => <BookingShot /> },
  { id: "reminders", title: "Reminders patients answer", copy: "Larkspur reminds each patient a day before and records the reply, so the front desk knows who is coming before the doors open.", shot: () => <ReminderShot /> },
  { id: "intake", title: "Intake done before the visit", copy: "Contact details, insurance and consent forms arrive with the booking, and the desk sees what is still missing at a glance.", shot: () => <IntakeShot /> },
  { id: "locations", title: "Every location in one view", copy: "Run several clinics from one workspace. Each location keeps its own hours and calendars, and the day is easy to compare.", shot: () => <LocationsShot /> },
]

const steps: { title: Message; copy: Message }[] = [
  { title: "Patients book online", copy: "Share one booking link on your website, in emails or on your clinic's listing." },
  { title: "Larkspur confirms and reminds", copy: "Every booking gets a confirmation and a reminder, and replies update the schedule." },
  { title: "Your team runs the day", copy: "The desk checks patients in, fills gaps from the waitlist and keeps clinicians on time." },
]

const popularArticles = ["create-a-booking-link", "connect-a-calendar", "update-reminders"]

export function FrontLandingPage() {
  const readerLanguage = useLanguage()
  const t = useT()
  const router = useRouter()
  const [priceBefore, priceAfter] = t("Plans from {price} a month.").split("{price}")
  const stepNumber = new Intl.NumberFormat(localeForLanguage(readerLanguage), { minimumIntegerDigits: 2 }).format
  return (
    <div className="flex flex-col gap-20 sm:gap-28">
      <section aria-labelledby="fd-landing-heading" className="grid items-center gap-8 sm:gap-12 lg:min-h-[29rem] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-10 xl:gap-14">
        <div className="flex min-w-0 flex-col items-start">
          <p className="mb-4 text-[13px] font-semibold text-[color:var(--fd-swatch,#187765)] dark:text-[color:var(--fd-accent,#55bdab)]">
            {t("Clinic scheduling software")}
          </p>
          <h1 id="fd-landing-heading" data-page-heading tabIndex={-1} className="text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance outline-none">
            {t("Keep your clinic day on schedule.")}
          </h1>
          <p className="mt-4 max-w-[30rem] text-[16px] leading-relaxed text-pretty text-muted-foreground sm:text-[18px]">
            {t("Larkspur brings online booking, shared calendars, reminders and intake into one calm workspace for your front desk.")}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Button variant="primary" size="lg" render={<a {...linkProps(router, "/front/pricing")} />}>{t("See plans")}<ArrowRight {...icon} className="rtl:-scale-x-100" /></Button>
            <Button size="lg" render={<a {...linkProps(router, "/")} />}>{t("Open the demo workspace")}</Button>
          </div>
          <p className="mt-4 text-[13px] text-muted-foreground">{priceBefore}<bdi>{moneyWhole(plans[0].price, readerLanguage)}</bdi>{priceAfter}</p>
        </div>
        <DayViewShot />
      </section>

      <section aria-labelledby="fd-landing-steps" className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 id="fd-landing-steps" className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("How a visit runs on Larkspur")}</h2>
          <p className="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-muted-foreground">{t("From the first click to the check-in, each step updates the same schedule your team works from.")}</p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map(({ title, copy }, index) => (
            <li key={title} className="flex flex-col gap-2 border-t border-border pt-4">
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">{stepNumber(index + 1)}</span>
              <h3 className="text-[16px] font-semibold tracking-tight">{t(title)}</h3>
              <p className="text-[14px] leading-relaxed text-muted-foreground">{t(copy)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="features" aria-labelledby="fd-landing-features" className="flex scroll-mt-6 flex-col gap-8 sm:gap-10">
        <div className="max-w-[40rem]">
          <h2 id="fd-landing-features" className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("From the first booking to the last reminder")}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{t("The tools a front desk reaches for all day, built around one shared schedule.")}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {features.map(({ id, title, copy, shot }) => (
            <Card key={id} className="gap-0 overflow-hidden p-0">
              <div className="px-5 pt-5 sm:px-7 sm:pt-7">
                <h3 className="text-[17px] font-semibold tracking-tight">{t(title)}</h3>
                <p className="mt-2 max-w-[34rem] text-[14px] leading-relaxed text-muted-foreground">{t(copy)}</p>
              </div>
              <div className="mt-6 flex flex-1 flex-col justify-end bg-muted/45 px-5 pt-5 pb-0 sm:mt-7 sm:px-10 sm:pt-8 dark:bg-muted/25">
                <div className="mx-auto w-full max-w-[24rem] translate-y-px [&_figure>div>div]:rounded-b-none [&_figure>div>div]:border-b-0">{shot()}</div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <PlansTeaser />
      <HelpTeaser />

      <section aria-labelledby="fd-landing-cta" className="flex flex-col items-start gap-6 rounded-[20px] bg-[#133d35] px-6 py-10 text-[#eef8f4] sm:flex-row sm:items-center sm:justify-between sm:px-12 sm:py-14 dark:bg-[#10302a]">
        <div className="max-w-[34rem]">
          <h2 id="fd-landing-cta" className="text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("Give your front desk a calmer day.")}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#eef8f4]/75">{t("Start with one clinic and add locations as you grow. Change plans or billing cycle at any time.")}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button size="lg" className="[--button-face:#ffffff] [--button-ink:#133d35]" render={<a {...linkProps(router, "/front/pricing")} />}>{t("See plans")}<ArrowRight {...icon} className="rtl:-scale-x-100" /></Button>
          <Button size="lg" variant="ghost" className="bg-none! text-[#eef8f4] shadow-none! hover:bg-white/10!" render={<a {...linkProps(router, "/front/help-center")} />}>{t("Visit the help center")}</Button>
        </div>
      </section>
    </div>
  )
}

function PlansTeaser() {
  const readerLanguage = useLanguage()
  const t = useT()
  const language = useLanguage()
  const router = useRouter()
  const [before, after] = t("{amount} per month").split("{amount}")
  return (
    <section aria-labelledby="fd-landing-plans" className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-[36rem]">
          <h2 id="fd-landing-plans" className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("A plan for each stage of your practice")}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{t("Every plan includes online booking, reminders and a shared calendar. Pay monthly, or yearly and save two months.")}</p>
        </div>
        <Button render={<a {...linkProps(router, "/front/pricing")} />}>{t("Compare plans")}<ArrowRight {...icon} className="rtl:-scale-x-100" /></Button>
      </div>
      <ul className="grid gap-3 md:grid-cols-3">
        {plans.map((plan) => (
          <li key={plan.id}>
            <a {...linkProps(router, `/front/checkout?plan=${plan.id}&interval=monthly`)}
              className={cn("group flex h-full flex-col gap-4 rounded-[16px] border p-5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                plan.id === "growth" ? "border-foreground/25 bg-card" : "border-border hover:border-foreground/20")}>
              <span className="flex items-center justify-between gap-3">
                <span className="text-[16px] font-semibold">{plan.name}</span>
                <span className="text-[13px] text-muted-foreground">{t("{count} team seats").replace("{count}", count(plan.seats, readerLanguage))}</span>
              </span>
              <span className="text-[13px] leading-relaxed text-muted-foreground">{translate(language, plan.description)}</span>
              <span className="mt-auto flex items-end justify-between gap-3">
                <span className="flex items-baseline gap-1.5 text-muted-foreground">
                  {before && <span className="text-[13px]">{before}</span>}
                  <bdi className="text-[26px] leading-none font-semibold tracking-tight text-foreground tabular-nums">{moneyWhole(plan.price, readerLanguage)}</bdi>
                  {after && <span className="text-[13px]">{after.trim()}</span>}
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] font-medium">
                  {t("Choose {plan}").replace("{plan}", plan.name)}
                  <ArrowRight {...icon} className="transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function HelpTeaser() {
  const t = useT()
  const router = useRouter()
  const picks = popularArticles.map((slug) => articles.find((article) => article.slug === slug)).filter((article) => !!article)
  return (
    <section aria-labelledby="fd-landing-help" className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
      <div>
        <h2 id="fd-landing-help" className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("Set up in an afternoon")}</h2>
        <p className="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-muted-foreground">{t("Step-by-step guides walk your team through booking links, calendar sync and reminders.")}</p>
        <Button className="mt-6" render={<a {...linkProps(router, "/front/help-center")} />}>{t("Visit the help center")}<ArrowRight {...icon} className="rtl:-scale-x-100" /></Button>
      </div>
      <ul className="flex flex-col border-t border-border">
        {picks.map((article) => (
          <li key={article.id} className="border-b border-border">
            <a {...linkProps(router, `/front/help-center/${article.slug}`)} lang="en"
              className="group flex items-start justify-between gap-6 rounded-[6px] py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold tracking-tight group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4">{article.title}</span>
                <span className="mt-1 block text-[14px] leading-relaxed text-muted-foreground">{article.summary}</span>
              </span>
              <ArrowUpRight {...icon} className="mt-1 shrink-0 text-muted-foreground rtl:-scale-x-100" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
