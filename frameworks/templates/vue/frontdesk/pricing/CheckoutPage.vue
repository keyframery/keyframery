<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"

import { plans as samplePlans, workspacePlanId } from "../data/billing"
import { useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import CheckoutOrder from "./CheckoutOrder.vue"

const props = defineProps<{ publicPage?: boolean }>()
const t = useT()
const router = useRouter()
const { state } = useStore()
const plan = computed(() => {
  const plans = props.publicPage ? samplePlans : state.plans
  const requested = router.query.get("plan")
  return plans.find(({ id }) => id === (requested ?? (props.publicPage ? workspacePlanId : state.workspacePlanId)))
})
const interval = computed(() => {
  const requested = router.query.get("interval")
  if (requested === "monthly" || requested === "yearly") return requested
  return props.publicPage ? "monthly" : state.workspacePlanInterval
})
const pricingPath = computed(() => `${props.publicPage ? "/front/pricing" : "/pricing"}?interval=${interval.value}`)
const description = computed(() => t("Review your plan and try a test payment."))
const back = computed(() => ({ to: pricingPath.value, label: t("Pricing") }))
const available = computed(() => props.publicPage || !!plan.value && plan.value.seats >= state.team.length)
</script>

<template>
  <div :class="publicPage ? 'mx-auto flex w-full max-w-[960px] flex-col gap-6 sm:gap-8' : pageStack">
    <header v-if="publicPage">
      <Button variant="ghost" size="sm" class="-ms-2 mb-2">
        <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, back.to))"><component :is="children" /></a></template>
        <ArrowLeft v-bind="icon" class="rtl:-scale-x-100" />{{ back.label }}
      </Button>
      <h1 data-page-heading tabindex="-1" class="text-[clamp(2rem,5vw,3rem)] leading-tight font-semibold tracking-[-0.045em] outline-none">{{ t("Checkout") }}</h1>
      <p class="mt-2 text-[15px] text-muted-foreground">{{ description }}</p>
    </header>
    <PageHeader v-else :title="t('Checkout')" :description="description" :back="back" />
    <CheckoutOrder v-if="plan && available" :key="`${plan.id}/${interval}`" :plan="plan" :interval="interval" :pricing-path="pricingPath" :public-page="!!publicPage" />
    <Card v-else>
      <CardContent class="flex flex-wrap items-center justify-between gap-3">
        <p>{{ t(plan ? "This plan does not have enough seats for your team." : "This plan is unavailable. Choose another plan to continue.") }}</p>
        <Button>
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, pricingPath))"><component :is="children" /></a></template>
          {{ t("Compare plans") }}
        </Button>
      </CardContent>
    </Card>
  </div>
</template>
