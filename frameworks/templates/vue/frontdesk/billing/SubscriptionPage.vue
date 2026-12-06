<script setup lang="ts">
import { Check } from "@lucide/vue"
import { computed } from "vue"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

import { subscriptionMrr } from "../data"
import { ErrorPage } from "../errors"
import { count, date, money } from "../format"
import { useLanguage } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack } from "../kit"
import { usePeopleLabel, usePeopleT } from "../people-strings"
import { can, useStore } from "../store"
import ChangePlanDialog from "./ChangePlanDialog.vue"
import RecentInvoices from "./RecentInvoices.vue"
import StatusBadge from "./StatusBadge.vue"
import SubscriptionActions from "./SubscriptionActions.vue"
import { intervals, listPath, portfolioMrr } from "./subscription-values"

const props = defineProps<{ id: string }>()
const { state } = useStore()
const t = usePeopleT()
const label = usePeopleLabel()
const readerLanguage = useLanguage()
const subscription = computed(() => state.subscriptions.find((row) => row.id === props.id))
const company = computed(() => state.companies.find((row) => row.id === subscription.value?.companyId))
const plan = computed(() => state.plans.find((row) => row.id === subscription.value?.planId))
const customer = computed(() => company.value?.name ?? t("Unknown customer"))
const subscriptionFacts = computed(() => {
  const active = subscription.value
  if (!active) return []
  const language = readerLanguage.value
  return [
    [t("Billing cycle"), t(intervals[active.interval])],
    [t("Seats"), plan.value ? t("{seats} of {total}", { seats: count(active.seats, language), total: count(plan.value.seats, language) }) : count(active.seats, language)],
    [t("Started"), date(active.startedAt, language)],
    active.endedAt ? [t("Ended"), date(active.endedAt, language)] : [
      active.status === "trialing" ? t("Trial ends") : t("Next renewal"),
      active.status === "active" || active.status === "trialing" ? date(active.renewsAt, language) : "—",
    ],
  ]
})
</script>

<template>
  <div v-if="subscription" :class="pageStack">
    <PageHeader :title="company?.name ?? t('Subscription')" :back="{ to: listPath, label: t('Subscriptions') }"><template #badges><StatusBadge :status="subscription.status" /></template><template #description><bdi class="font-mono text-xs">{{ subscription.id }}</bdi></template><template v-if="can(state, 'billing:write') && subscription.status !== 'canceled'" #actions>
        <ChangePlanDialog :subscription="subscription" :plans="state.plans" :customer="customer" :total-mrr="portfolioMrr(state.subscriptions)" />
        <SubscriptionActions :subscription="subscription" :customer="customer" />
      </template></PageHeader>

    <div class="grid items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div class="grid min-w-0 gap-[var(--fd-section)]">
        <Card>
          <CardHeader>
            <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Current plan") }}</CardTitle>
            <CardDescription><template v-if="plan"><bdi>{{ label(plan.description) }}</bdi></template><template v-else>{{ t("Plan pricing is unavailable.") }}</template></CardDescription>
          </CardHeader>
          <CardContent v-if="plan" class="flex flex-col gap-4">
              <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span class="text-xl font-semibold tracking-tight">{{ plan.name }}</span>
                <span class="text-muted-foreground">
                  <bdi class="text-xl font-semibold text-foreground tabular-nums">{{ money(subscription.interval === "yearly" ? plan.yearlyPrice : plan.price, readerLanguage) }}</bdi>
                  {{ " " }}{{ subscription.interval === "yearly" ? t("/ year") : t("/ month") }}
                </span>
              </div>
              <ul class="grid gap-x-4 gap-y-2 border-t border-border pt-4 sm:grid-cols-2">
                <li v-for="feature in plan.features" :key="feature" class="flex items-center gap-2"><Check v-bind="icon" class="shrink-0 text-[var(--chart-1)]" /><bdi>{{ label(feature) }}</bdi></li>
              </ul>
            </CardContent>
        </Card>
        <RecentInvoices :company-id="subscription.companyId" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Billing details") }}</CardTitle>
          <CardDescription><template v-if="company"><InlineLink :to="`/crm/companies/${company.id}`">{{ company.name }}</InlineLink></template><template v-else>{{ customer }}</template></CardDescription>
        </CardHeader>
        <CardContent>
          <dl class="grid gap-3">
            <div v-for="([label, value]) in subscriptionFacts" :key="label" class="flex items-baseline justify-between gap-2">
                <dt class="text-muted-foreground">{{ label }}</dt>
                <dd class="text-end font-medium tabular-nums"><bdi>{{ value }}</bdi></dd>
              </div>
            <div class="flex justify-between gap-2 border-t border-border pt-3">
              <dt>{{ t("Monthly recurring revenue") }}</dt>
              <dd class="font-semibold tabular-nums"><bdi>{{ money(subscriptionMrr(subscription), readerLanguage) }}</bdi></dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  </div>
  <ErrorPage v-else code="404" />
</template>
