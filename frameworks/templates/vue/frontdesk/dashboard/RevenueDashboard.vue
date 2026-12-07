<script setup lang="ts">
import { ChartNoAxesCombined, CircleDollarSign, RefreshCcw, Wallet } from "@lucide/vue"
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import { revenueData, type RevenuePeriod } from "../dashboard-revenue"
import { change, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RecordLink, SeriesChart, useDashboardFormat } from "../dashboard-widgets"
import { TODAY } from "../data"
import { translate, useLanguage, useT } from "../i18n"
import { useStore } from "../store"

const props = defineProps<{ months: RevenuePeriod }>()
const t = useT()
const language = useLanguage()
const { state } = useStore()
const format = useDashboardFormat()
const data = computed(() => revenueData(state, props.months))
const plans = computed(() => data.value.plans.map((plan) => ({ ...plan, label: translate(language.value, plan.label) })))
const timeline = computed(() => data.value.rows.map((row) => ({ ...row, period: format.month(row.month) })))
const stats = computed(() => {
  const { mrr, priorMrr, arr, averageChurn, lifetimeValue, rows } = data.value
  return [
    { label: t("Monthly recurring revenue"), value: mrr, format: format.money, delta: change(mrr, priorMrr), comparison: t("vs prior month"), icon: CircleDollarSign, series: { data: rows.map((row) => row.mrr), labels: timeline.value.map((row) => row.period) } },
    { label: t("Annual recurring revenue"), value: arr, format: format.money, comparison: t("At the current run rate"), icon: ChartNoAxesCombined },
    { label: t("Average monthly churn"), value: averageChurn, format: format.percent, comparison: t("Paid subscriptions lost"), icon: RefreshCcw, downIsGood: true },
    { label: t("Estimated lifetime value"), value: lifetimeValue ?? 0, format: lifetimeValue === null ? () => "—" : format.money, comparison: t("Monthly revenue per account ÷ churn"), icon: Wallet },
  ]
})
const companies = computed(() => new Map(state.companies.map(({ id, name }) => [id, name])))
const invoices = computed(() => data.value.invoiceDue.slice(0, 6).map((invoice) => ({
  invoice, company: companies.value.get(invoice.companyId),
  overdue: invoice.status === "overdue" || Date.parse(invoice.dueAt) < TODAY,
})))
</script>

<template>
  <section :aria-label="t('Revenue')" :class="dashboardStack">
    <Metrics :label="t('Revenue metrics')" :items="stats" />
    <div :class="dashboardGrid">
      <Panel :title="t('Recurring revenue')" :description="t('Historical month-end and current MRR')" class="lg:col-span-2">
        <SeriesChart
          :title="t('Recurring revenue')"
          type="area"
          :data="timeline"
          :config="{ mrr: { label: t('Monthly recurring revenue'), color: 'var(--chart-1)' } }"
          :format-value="format.money"
          :format-tick="format.compactMoney"
        />
      </Panel>
      <Panel :title="t('Plan mix')" :description="t('Recurring revenue by active plan')">
        <template #action><PanelLink to="/billing/subscriptions">{{ t("Subscriptions") }}</PanelLink></template>
        <MixChart :title="t('Plan mix')" :items="plans" :format="format.money" />
        <ul v-if="plans.some((plan) => plan.accounts > 0)" class="mt-3 divide-y divide-border" :aria-label="t('Active accounts by plan')">
          <li v-for="plan in plans" :key="plan.label" class="flex justify-between gap-3 py-2 first:pt-0 last:pb-0">
            <span class="flex-1 truncate font-medium">{{ plan.label }}</span>
            <span class="text-muted-foreground tabular-nums">{{ format.number(plan.accounts) }} {{ t(plan.accounts === 1 ? "account" : "accounts") }}</span>
          </li>
        </ul>
      </Panel>
    </div>
    <div class="grid gap-[var(--fd-gap)] xl:grid-cols-2">
      <Panel :title="t('MRR movement')" :description="t('New, expanded and lost recurring revenue')">
        <template #action>
          <div class="text-end">
            <p class="text-[15px] font-semibold tabular-nums">{{ format.money(data.expansion) }}</p>
            <p class="text-[12px] text-muted-foreground">{{ t("Expansion") }}</p>
          </div>
        </template>
        <SeriesChart
          :title="t('MRR movement')"
          type="bar"
          stacked
          :data="timeline.map((row) => ({ ...row, contraction: -row.contraction, churn: -row.churn }))"
          :config="{
            newMrr: { label: t('New MRR'), color: 'var(--chart-1)' },
            expansion: { label: t('Expansion'), color: 'var(--chart-2)' },
            contraction: { label: t('Contraction'), color: 'var(--chart-4)' },
            churn: { label: t('Churn'), color: 'var(--destructive)' },
          }"
          :format-value="format.money"
          :format-tick="format.compactMoney"
        />
      </Panel>
      <Panel :title="t('Cash flow')" :description="t('Monthly inflows and outflows')">
        <template #action>
          <div class="text-end">
            <p class="text-[15px] font-semibold tabular-nums">{{ format.money(data.cashIn - data.cashOut) }}</p>
            <p class="text-[12px] text-muted-foreground">{{ t("Net cash flow") }}</p>
          </div>
        </template>
        <SeriesChart
          :title="t('Cash flow')"
          type="bar"
          :data="timeline"
          :config="{ cashIn: { label: t('Cash in'), color: 'var(--chart-1)' }, cashOut: { label: t('Cash out'), color: 'var(--chart-4)' } }"
          :format-value="format.money"
          :format-tick="format.compactMoney"
        />
      </Panel>
    </div>
    <Panel :title="t('Invoices due')" :description="t('Open balances awaiting payment')">
      <template #action><PanelLink to="/billing/invoices">{{ t("All invoices") }}</PanelLink></template>
      <Table v-if="invoices.length" :aria-label="t('Invoices due')" class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:0.4rem] sm:[--table-padding:0.75rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Invoice") }}</TableHead>
            <TableHead class="hidden w-24 text-end sm:table-cell">{{ t("Due date") }}</TableHead>
            <TableHead class="w-20 text-end sm:w-24">{{ t("Status") }}</TableHead>
            <TableHead class="w-24 text-end sm:w-28">{{ t("Amount") }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="{ invoice, company, overdue } in invoices" :key="invoice.id">
            <TableCell>
              <RecordLink :to="`/billing/invoices/${invoice.id}`">{{ invoice.number }}</RecordLink>
              <span class="block truncate text-[12px] text-muted-foreground">{{ company }}</span>
            </TableCell>
            <TableCell class="hidden text-end text-muted-foreground sm:table-cell">{{ format.day(invoice.dueAt) }}</TableCell>
            <TableCell class="text-end"><Badge :variant="overdue ? 'destructive' : 'outline'">{{ t(overdue ? "Overdue" : "Due") }}</Badge></TableCell>
            <TableCell class="text-end font-medium">{{ format.exactMoney(invoice.total) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <NoRecords v-else>{{ t("There are no outstanding invoices.") }}</NoRecords>
    </Panel>
  </section>
</template>
