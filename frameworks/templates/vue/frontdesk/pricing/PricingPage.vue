<script setup lang="ts">
import { ArrowRight, Check } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"

import { plans as samplePlans } from "../data/billing"
import { count, money, moneyWhole } from "../format"
import FaqAnswers from "../help/FaqAnswers.vue"
import { translate, useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import BillingCycle from "./BillingCycle.vue"
import PlanComparison from "./PlanComparison.vue"

const props = defineProps<{ publicPage?: boolean }>()
const t = useT()
const language = useLanguage()
const router = useRouter()
const { state } = useStore()
const plans = computed(() => props.publicPage ? samplePlans : state.plans)
const interval = computed(() => {
  const selected = router.query.get("interval")
  if (selected === "monthly" || selected === "yearly") return selected
  return props.publicPage ? "monthly" : state.workspacePlanInterval
})
const yearly = computed(() => interval.value === "yearly")
const canCheckout = computed(() => props.publicPage || can(state, "billing:write"))
const checkoutPath = computed(() => props.publicPage ? "/front/checkout" : "/checkout")
const planDescription = computed(() => props.publicPage
  ? t("Compare scheduling plans for a single clinic, a growing practice or a care network.")
  : t("Compare plans and choose the right capacity for your workspace."))
const hasSavings = computed(() => plans.value.length > 0 && plans.value.every((plan) => plan.yearlyPrice === 10 * plan.price))
const billingQuestions = computed(() => state.faqs.filter(({ categoryId }) => categoryId === "account-billing"))
const priceCopy = computed(() => t(yearly.value ? "{amount} per year" : "{amount} per month").split("{amount}"))
const cards = computed(() => plans.value.map((plan) => {
  const currentPlan = !props.publicPage && plan.id === state.workspacePlanId
  const amount = yearly.value ? plan.yearlyPrice : plan.price
  return {
    plan, currentPlan,
    currentCycle: currentPlan && interval.value === state.workspacePlanInterval,
    canFit: props.publicPage || plan.seats >= state.team.length,
    highlighted: props.publicPage ? plan.id === "growth" : currentPlan,
    formatted: amount % 100 === 0 ? moneyWhole(amount, language.value) : money(amount, language.value),
    target: `${checkoutPath.value}?${new URLSearchParams({ plan: plan.id, interval: interval.value })}`,
  }
}))
</script>

<template>
  <div :class="publicPage ? 'flex flex-col gap-8 sm:gap-11' : pageStack">
    <header v-if="publicPage" class="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        <h1 data-page-heading tabindex="-1" class="text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.045em] outline-none">{{ t("Clinic scheduling plans") }}</h1>
        <p class="mt-3 max-w-[49ch] text-[15px] leading-6 text-muted-foreground">{{ planDescription }}</p>
      </div>
      <BillingCycle :interval="interval" :savings="hasSavings" public-page />
    </header>
    <PageHeader v-else :title="t('Pricing')" :description="planDescription">
      <template #actions><BillingCycle :interval="interval" :savings="hasSavings" /></template>
    </PageHeader>

    <div :class="['grid grid-cols-1 gap-4 md:grid-cols-3', publicPage && 'sm:[--card-padding:1.5rem]']">
      <Card
        v-for="{ plan, currentPlan, currentCycle, canFit, highlighted, formatted, target } in cards" :key="plan.id"
        :class="['min-w-0 gap-5 border', highlighted ? 'border-[#9abeb2] [--card-face:#f3f8f6] dark:border-[#41695d] dark:[--card-face:#192521]' : 'border-transparent']"
      >
        <CardHeader>
          <div class="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1">
            <CardTitle class="text-[17px]">
              <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
              {{ plan.name }}
            </CardTitle>
            <Badge v-if="currentPlan" variant="outline">{{ t("Current plan") }}</Badge>
          </div>
          <CardDescription class="md:min-h-10">{{ translate(language, plan.description) }}</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-1 flex-col gap-4">
          <div class="flex flex-wrap items-baseline gap-x-1.5 text-muted-foreground">
            <span v-if="priceCopy[0]">{{ priceCopy[0] }}</span>
            <bdi class="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">{{ formatted }}</bdi>
            <span v-if="priceCopy[1]">{{ priceCopy[1].trim() }}</span>
          </div>
          <p class="border-t border-border pt-4 text-[13px] font-medium">{{ t("{count} team seats").replace("{count}", count(plan.seats, language)) }}</p>
          <ul class="flex flex-col gap-2.5 text-[13px]">
            <li v-for="feature in plan.features" :key="feature" class="flex items-start gap-2 leading-5">
              <Check v-bind="icon" class="mt-0.5 shrink-0 text-[#3c6c5d] dark:text-[#a4cbbb]" />
              <span>{{ translate(language, feature) }}</span>
            </li>
          </ul>
        </CardContent>
        <CardFooter v-if="canCheckout" class="flex-col items-stretch gap-2">
          <Button v-if="canFit && !currentCycle" :variant="highlighted ? 'primary' : 'default'" :size="publicPage ? 'lg' : 'md'">
            <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, target))"><component :is="children" /></a></template>
            {{ t("Choose {plan}").replace("{plan}", plan.name) }}
            <ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
          </Button>
          <Button v-else type="button" disabled>{{ t(canFit ? "Current plan" : "Your team needs more seats.") }}</Button>
        </CardFooter>
      </Card>
    </div>

    <PlanComparison v-if="plans.length" :plans="plans" />
    <section v-if="publicPage" aria-labelledby="fd-pricing-questions" class="grid gap-4 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-12">
      <div class="flex flex-col items-start gap-2">
        <h2 id="fd-pricing-questions" class="text-lg font-semibold tracking-tight">{{ t("Billing questions") }}</h2>
        <p class="max-w-xs text-[13px] leading-relaxed text-muted-foreground">{{ t("What clinics ask before they choose a plan. Anything else is answered in the help center.") }}</p>
        <InlineLink to="/front/help-center" class="text-[13px]">{{ t("Browse the help center") }}</InlineLink>
      </div>
      <FaqAnswers :questions="billingQuestions" />
    </section>
    <div v-else class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border px-4 py-3 text-[13px] sm:px-5">
      <span class="text-muted-foreground">{{ t("Have a question about your plan?") }}</span>
      <InlineLink to="/faq">{{ t("FAQ") }}</InlineLink>
    </div>
  </div>
</template>
