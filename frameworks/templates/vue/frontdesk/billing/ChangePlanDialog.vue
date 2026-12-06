<script setup lang="ts">
import { ArrowRight, Repeat2 } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/keyframery/dialog"

import { monthlyPlanRevenue, subscriptionMrr, type Plan, type Subscription } from "../data"
import { count, money } from "../format"
import { useLanguage } from "../i18n"
import { Choice, icon, LabelledField } from "../kit"
import { usePeopleT } from "../people-strings"
import { useStore } from "../store"
import { filterOptions, intervals } from "./subscription-values"

const { subscription, plans } = defineProps<{ subscription: Subscription; plans: Plan[]; customer: string; totalMrr: number }>()
const readerLanguage = useLanguage()
const { actions } = useStore()
const t = usePeopleT()
const open = ref(false)
const planId = ref(subscription.planId)
const interval = ref(subscription.interval)
const error = ref("")
const plan = computed(() => plans.find((row) => row.id === planId.value))
const current = computed(() => subscriptionMrr(subscription))
const projected = computed(() => subscription.status === "active" && plan.value ? monthlyPlanRevenue(plan.value, interval.value) : 0)
const changed = computed(() => planId.value !== subscription.planId || interval.value !== subscription.interval)

function onOpenChange(next: boolean) {
  if (next) {
    planId.value = subscription.planId
    interval.value = subscription.interval
    error.value = ""
  }
  open.value = next
}
function submit() {
  if (!plan.value || !changed.value) return
  try {
    actions.changeSubscriptionPlan(subscription.id, plan.value.id, interval.value)
    open.value = false
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("The plan could not be changed.")
  }
}
</script>

<template>
  <Dialog :open="open" @open-change="onOpenChange">
    <DialogTrigger><template #render="{ props, children }"><Button v-bind="mergeProps(props, { 'variant': 'primary' })"><component :is="children" /></Button></template><Repeat2 v-bind="icon" />{{ t("Change plan") }}</DialogTrigger>
    <DialogBackdrop />
    <DialogContent>
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Change plan") }}</DialogTitle>
          <DialogDescription>{{ t("Update the subscription for {customer}.", { customer }) }}</DialogDescription>
        </DialogHeader>
        <div class="grid gap-3 sm:grid-cols-2">
          <LabelledField :label="t('Plan')">
            <Choice :label="t('Plan')" :value="planId" @change="planId = $event" :options="plans.map((row) => ({ value: row.id, label: row.name }))" />
          </LabelledField>
          <LabelledField :label="t('Billing cycle')">
            <Choice :label="t('Billing cycle')" :value="interval" @change="interval = $event === 'yearly' ? 'yearly' : 'monthly'" :options="filterOptions(intervals, t)" />
          </LabelledField>
        </div>
        <div class="rounded-xl border border-border bg-muted/40 px-3 py-3 text-[13px]" aria-live="polite">
          <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span>{{ t("Workspace MRR") }}</span>
            <span class="inline-flex items-center gap-2 tabular-nums">
              <bdi dir="ltr" class="text-muted-foreground">{{ money(totalMrr, readerLanguage) }}</bdi>
              <ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
              <bdi dir="ltr" class="font-semibold">{{ money(totalMrr + projected - current, readerLanguage) }}</bdi>
            </span>
          </div>
          <p class="mt-1 text-xs text-muted-foreground">
            {{ projected === current ? t("No change in monthly recurring revenue.") : t(projected > current ? "{amount} increase per month." : "{amount} decrease per month.", { amount: money(Math.abs(projected - current), readerLanguage) }) }}
          </p>
        </div>
        <p v-if="plan && plan.seats &lt; subscription.seats" class="text-xs text-muted-foreground">{{ t("Included seats will change from {from} to {to}.", { from: count(subscription.seats, readerLanguage), to: count(plan.seats, readerLanguage) }) }}</p>
        <p v-if="error" role="alert" class="text-[13px] text-destructive">{{ error }}</p>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button variant="primary" type="submit" :disabled="!plan || !changed" :data-agent-confirm="`Changes ${customer} to ${plan?.name ?? planId}, billed ${interval}`">
            {{ t("Save plan") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
