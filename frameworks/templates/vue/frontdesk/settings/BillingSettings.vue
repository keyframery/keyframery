<script setup lang="ts">
import { CreditCard, Download, Plus } from "@lucide/vue"
import { computed, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Meter, MeterIndicator, MeterTrack } from "@/components/keyframery/meter"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { BillingReceipt, PaymentMethod } from "../data"
import { useFileSize } from "../files-strings"
import { count, date, localeForLanguage, money } from "../format"
import { translate, useT } from "../i18n"
import { csvCell, downloadText, icon } from "../kit"
import { RemovalDialog } from "../settings-kit"
import { can, storageQuota, storageUsed, useStore } from "../store"
import CardDialog from "./CardDialog.vue"
import PlanDialog from "./PlanDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const t = useT()
const language = computed(() => state.appearance.language)
const size = useFileSize()
const storage = computed(() => storageUsed(state))
const quota = computed(() => storageQuota(state))
const readable = computed(() => can(state, "billing:read"))
const writable = computed(() => can(state, "billing:write"))
const yearly = computed(() => state.workspacePlanInterval === "yearly")
const plan = computed(() => state.plans.find(({ id }) => id === state.workspacePlanId))
const changing = ref(false)
const adding = ref(false)
const removing = ref<PaymentMethod | null>(null)

function download(invoice: BillingReceipt) {
  if (!readable.value) return
  const billPlan = state.plans.find(({ id }) => id === invoice.planId)
  const rows = [
    [t("Invoice"), invoice.id],
    [t("Date"), date(invoice.date, language.value)],
    [t("Billed to"), state.settings.legalName],
    [t("Plan"), billPlan ? translate(language.value, billPlan.name) : invoice.planId],
    [t("Status"), invoice.status === "paid" ? t("Paid") : t("Due")],
    [t("Amount"), (invoice.amount / 100).toFixed(2)],
    [t("Currency"), state.settings.currency],
  ]
  downloadText(`${invoice.id}.csv`, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
}
const removal = computed(() => removing.value && writable.value ? {
  title: t("Remove this card?"),
  description: t("The card ending in {last4} will be removed from billing.").replace("{last4}", removing.value.last4),
  label: t("Remove"),
  confirm: `Removes the card ending ${removing.value.last4} from billing`,
  run: () => actions.removePaymentMethod(removing.value!.id),
} : null)
</script>

<template>
  <Card v-if="!readable"><CardContent>{{ t("Your role cannot view workspace billing.") }}</CardContent></Card>
  <template v-else>
    <Card v-if="plan">
      <CardHeader>
        <CardTitle>{{ t("{name} plan").replace("{name}", translate(language, plan.name)) }}</CardTitle>
        <CardDescription>{{ t(yearly ? "{amount} per year" : "{amount} per month").replace("{amount}", money(yearly ? plan.yearlyPrice : plan.price, language)) }}</CardDescription>
        <CardAction>
          <Button :disabled="!writable" @click="changing = true">{{ t("Change plan") }}</Button>
        </CardAction>
      </CardHeader>
      <CardContent class="grid gap-4 sm:grid-cols-2">
        <Meter :value="Math.min(state.team.length, plan.seats)" :max="plan.seats" :aria-label="t('Team seats')" :locale="localeForLanguage(language)" :get-value-label="() => `${count(state.team.length, language)} / ${count(plan?.seats ?? 0, language)}`" class="flex flex-col gap-2">
          <span class="flex w-full items-baseline justify-between gap-2">
            <span class="font-medium">{{ t("Team seats") }}</span>
            <span class="text-xs text-muted-foreground tabular-nums" dir="ltr">{{ count(state.team.length, language) }} / {{ count(plan.seats, language) }}</span>
          </span>
          <MeterTrack><MeterIndicator /></MeterTrack>
        </Meter>
        <Meter :value="Math.min(storage, quota)" :max="quota" :aria-label="t('Storage allowance')" :locale="localeForLanguage(language)" :get-value-label="() => `${size(storage)} / ${size(quota)}`" class="flex flex-col gap-2">
          <span class="flex w-full items-baseline justify-between gap-2">
            <span class="font-medium">{{ t("Storage allowance") }}</span>
            <span class="text-xs text-muted-foreground tabular-nums"><bdi>{{ size(storage) }}</bdi> / <bdi>{{ size(quota) }}</bdi></span>
          </span>
          <MeterTrack><MeterIndicator /></MeterTrack>
        </Meter>
      </CardContent>
    </Card>
    <Card>
      <CardHeader>
        <CardTitle>{{ t("Payment methods") }}</CardTitle>
        <CardDescription>{{ t("The default card is used for recurring billing.") }}</CardDescription>
        <CardAction>
          <Button :disabled="!writable" @click="adding = true">
            <Plus v-bind="icon" />
            {{ t("Add card") }}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p v-if="state.paymentMethods.length === 0" class="text-muted-foreground">{{ t("No cards on file.") }}</p>
        <ul class="divide-y divide-border">
          <li v-for="method in state.paymentMethods" :key="method.id" class="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
            <div class="flex min-w-0 items-center gap-3">
              <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><CreditCard v-bind="icon" /></span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5 font-medium">
                  <bdi>{{ method.brand }} ···· {{ method.last4 }}</bdi>
                  <Badge v-if="method.primary" variant="outline">{{ t("Default") }}</Badge>
                </div>
                <p class="mt-0.5 text-xs text-muted-foreground">{{ t("Expires {date}").replace("{date}", method.expiry.replace(/[0-9]/g, (digit) => count(Number(digit), language))) }}</p>
              </div>
            </div>
            <div v-if="writable" class="flex flex-wrap items-center gap-2">
              <Button v-if="!method.primary" size="sm" :data-agent-confirm="`Makes the card ending ${method.last4} the default payment method`" @click="actions.setPrimaryPaymentMethod(method.id)">
                {{ t("Make default") }}
              </Button>
              <Button size="sm" variant="ghost" :disabled="state.paymentMethods.length === 1" @click="removing = method">{{ t("Remove") }}</Button>
            </div>
          </li>
        </ul>
      </CardContent>
    </Card>
    <Card class="gap-3">
      <CardHeader>
        <CardTitle>{{ t("Billing history") }}</CardTitle>
        <CardDescription>{{ t("Download invoices for your records.") }}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table :aria-label="t('Billing history')" class="w-full [&_tr>*:first-child]:ps-0 [&_tr>*:last-child]:pe-0">
          <TableHeader>
            <TableRow>
              <TableHead class="text-start">{{ t("Invoice") }}</TableHead>
              <TableHead class="hidden text-start sm:table-cell">{{ t("Date") }}</TableHead>
              <TableHead class="px-1.5 text-start">{{ t("Status") }}</TableHead>
              <TableHead class="px-1.5 text-end">{{ t("Amount") }}</TableHead>
              <TableHead class="w-10 px-1 text-end"><span class="sr-only">{{ t("Download") }}</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="invoice in state.billingHistory" :key="invoice.id">
              <TableCell class="py-2 font-medium">
                <bdi>{{ invoice.id }}</bdi>
                <span class="block text-[11px] font-normal text-muted-foreground sm:hidden">{{ date(invoice.date, language) }}</span>
              </TableCell>
              <TableCell class="hidden text-muted-foreground sm:table-cell">{{ date(invoice.date, language) }}</TableCell>
              <TableCell class="px-1.5">
                <Badge :variant="invoice.status === 'paid' ? 'secondary' : 'outline'">{{ invoice.status === "paid" ? t("Paid") : t("Due") }}</Badge>
              </TableCell>
              <TableCell class="px-1.5 text-end tabular-nums"><bdi>{{ money(invoice.amount, language) }}</bdi></TableCell>
              <TableCell class="px-1 text-end">
                <Button size="icon-sm" variant="ghost" :aria-label="t('Download {invoice}').replace('{invoice}', invoice.id)" @click="download(invoice)"><Download v-bind="icon" /></Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
    <PlanDialog v-if="changing && writable" @close="changing = false" />
    <CardDialog v-if="adding && writable" @close="adding = false" />
    <RemovalDialog :removal="removal" @close="removing = null" />
  </template>
</template>
