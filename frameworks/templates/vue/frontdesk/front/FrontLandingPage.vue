<script setup lang="ts">
import { ArrowRight } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card } from "@/components/keyframery/card"

import { plans } from "../data"
import { localeForLanguage, moneyWhole } from "../format"
import { useLanguage, useT, type Message } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import BookingShot from "./BookingShot.vue"
import DayViewShot from "./DayViewShot.vue"
import HelpTeaser from "./HelpTeaser.vue"
import IntakeShot from "./IntakeShot.vue"
import LocationsShot from "./LocationsShot.vue"
import PlansTeaser from "./PlansTeaser.vue"
import ReminderShot from "./ReminderShot.vue"

const features = [
  { id: "booking", title: "Online booking that fills the right slots", copy: "Patients choose a visit type, a clinician and a time that is really free. Buffers, visit lengths and opening hours are applied for them.", shot: BookingShot },
  { id: "reminders", title: "Reminders patients answer", copy: "Larkspur reminds each patient a day before and records the reply, so the front desk knows who is coming before the doors open.", shot: ReminderShot },
  { id: "intake", title: "Intake done before the visit", copy: "Contact details, insurance and consent forms arrive with the booking, and the desk sees what is still missing at a glance.", shot: IntakeShot },
  { id: "locations", title: "Every location in one view", copy: "Run several clinics from one workspace. Each location keeps its own hours and calendars, and the day is easy to compare.", shot: LocationsShot },
] as const

const steps: { title: Message; copy: Message }[] = [
  { title: "Patients book online", copy: "Share one booking link on your website, in emails or on your clinic's listing." },
  { title: "Larkspur confirms and reminds", copy: "Every booking gets a confirmation and a reminder, and replies update the schedule." },
  { title: "Your team runs the day", copy: "The desk checks patients in, fills gaps from the waitlist and keeps clinicians on time." },
]

const language = useLanguage()
const t = useT()
const router = useRouter()
const priceCopy = computed(() => t("Plans from {price} a month.").split("{price}"))
const stepNumber = computed(() => new Intl.NumberFormat(localeForLanguage(language.value), { minimumIntegerDigits: 2 }).format)
</script>

<template>
  <div class="flex flex-col gap-20 sm:gap-28">
    <section aria-labelledby="fd-landing-heading" class="grid items-center gap-8 sm:gap-12 lg:min-h-[29rem] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-10 xl:gap-14">
      <div class="flex min-w-0 flex-col items-start">
        <p class="mb-4 text-[13px] font-semibold text-[color:var(--fd-swatch,#187765)] dark:text-[color:var(--fd-accent,#55bdab)]">{{ t("Clinic scheduling software") }}</p>
        <h1 id="fd-landing-heading" data-page-heading tabindex="-1" class="text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance outline-none">{{ t("Keep your clinic day on schedule.") }}</h1>
        <p class="mt-4 max-w-[30rem] text-[16px] leading-relaxed text-pretty text-muted-foreground sm:text-[18px]">{{ t("Larkspur brings online booking, shared calendars, reminders and intake into one calm workspace for your front desk.") }}</p>
        <div class="mt-6 flex flex-wrap items-center gap-2.5">
          <Button variant="primary" size="lg">
            <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/front/pricing'))"><component :is="children" /></a></template>
            {{ t("See plans") }}<ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
          </Button>
          <Button size="lg">
            <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/'))"><component :is="children" /></a></template>
            {{ t("Open the demo workspace") }}
          </Button>
        </div>
        <p class="mt-4 text-[13px] text-muted-foreground">{{ priceCopy[0] }}<bdi>{{ moneyWhole(plans[0].price, language) }}</bdi>{{ priceCopy[1] }}</p>
      </div>
      <DayViewShot />
    </section>

    <section aria-labelledby="fd-landing-steps" class="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
      <div>
        <h2 id="fd-landing-steps" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{{ t("How a visit runs on Larkspur") }}</h2>
        <p class="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-muted-foreground">{{ t("From the first click to the check-in, each step updates the same schedule your team works from.") }}</p>
      </div>
      <ol class="grid gap-3 sm:grid-cols-3">
        <li v-for="({ title, copy }, index) in steps" :key="title" class="flex flex-col gap-2 border-t border-border pt-4">
          <span class="text-[13px] font-medium text-muted-foreground tabular-nums">{{ stepNumber(index + 1) }}</span>
          <h3 class="text-[16px] font-semibold tracking-tight">{{ t(title) }}</h3>
          <p class="text-[14px] leading-relaxed text-muted-foreground">{{ t(copy) }}</p>
        </li>
      </ol>
    </section>

    <section id="features" aria-labelledby="fd-landing-features" class="flex scroll-mt-6 flex-col gap-8 sm:gap-10">
      <div class="max-w-[40rem]">
        <h2 id="fd-landing-features" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{{ t("From the first booking to the last reminder") }}</h2>
        <p class="mt-3 text-[15px] leading-relaxed text-muted-foreground">{{ t("The tools a front desk reaches for all day, built around one shared schedule.") }}</p>
      </div>
      <div class="grid gap-4 md:grid-cols-2">
        <Card v-for="{ id, title, copy, shot } in features" :key="id" class="gap-0 overflow-hidden p-0">
          <div class="px-5 pt-5 sm:px-7 sm:pt-7">
            <h3 class="text-[17px] font-semibold tracking-tight">{{ t(title) }}</h3>
            <p class="mt-2 max-w-[34rem] text-[14px] leading-relaxed text-muted-foreground">{{ t(copy) }}</p>
          </div>
          <div class="mt-6 flex flex-1 flex-col justify-end bg-muted/45 px-5 pt-5 pb-0 sm:mt-7 sm:px-10 sm:pt-8 dark:bg-muted/25">
            <div class="mx-auto w-full max-w-[24rem] translate-y-px [&_figure>div>div]:rounded-b-none [&_figure>div>div]:border-b-0"><component :is="shot" /></div>
          </div>
        </Card>
      </div>
    </section>

    <PlansTeaser />
    <HelpTeaser />

    <section aria-labelledby="fd-landing-cta" class="flex flex-col items-start gap-6 rounded-[20px] bg-[#133d35] px-6 py-10 text-[#eef8f4] sm:flex-row sm:items-center sm:justify-between sm:px-12 sm:py-14 dark:bg-[#10302a]">
      <div class="max-w-[34rem]">
        <h2 id="fd-landing-cta" class="text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{{ t("Give your front desk a calmer day.") }}</h2>
        <p class="mt-3 text-[15px] leading-relaxed text-[#eef8f4]/75">{{ t("Start with one clinic and add locations as you grow. Change plans or billing cycle at any time.") }}</p>
      </div>
      <div class="flex flex-wrap gap-2.5">
        <Button size="lg" class="[--button-face:#ffffff] [--button-ink:#133d35]">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/front/pricing'))"><component :is="children" /></a></template>
          {{ t("See plans") }}<ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
        </Button>
        <Button size="lg" variant="ghost" class="bg-none! text-[#eef8f4] shadow-none! hover:bg-white/10!">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/front/help-center'))"><component :is="children" /></a></template>
          {{ t("Visit the help center") }}
        </Button>
      </div>
    </section>
  </div>
</template>
