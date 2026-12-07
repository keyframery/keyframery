<script setup lang="ts">
import { Activity, Eye, MousePointer2, UserRoundPlus } from "@lucide/vue"
import { computed } from "vue"

import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@/components/keyframery/meter"

import { analyticsData, dimensionLabel, FUNNEL } from "../dashboard-analytics"
import { change, dashboardGrid, dashboardStack, Metrics, MixChart, Panel, RankedList, SeriesChart, share, sum, useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import { type Period, useStore } from "../store"
import RetentionCohorts from "./RetentionCohorts.vue"

const props = defineProps<{ period: Period }>()
const t = useT()
const { state } = useStore()
const format = useDashboardFormat()
const data = computed(() => analyticsData(state, props.period))
const named = (rows: { label: string; value: number }[]) => rows.map((row) => ({ ...row, label: dimensionLabel(row.label, t.language) }))
const labels = computed(() => data.value.buckets.map((row) => format.day(row.date)))
const stats = computed(() => {
  const { totals, before, buckets } = data.value
  const activation = share(totals.activated, totals.signups)
  const comparison = t("vs previous period")
  return [
    { label: t("Visitors"), value: totals.visitors, format: format.number, delta: change(totals.visitors, before.visitors), icon: MousePointer2, series: { labels: labels.value, data: buckets.map((row) => row.visitors) }, comparison },
    { label: t("Page views"), value: totals.views, format: format.number, delta: change(totals.views, before.views), icon: Eye, series: { labels: labels.value, data: buckets.map((row) => row.views) }, comparison },
    { label: t("Signups"), value: totals.signups, format: format.number, delta: change(totals.signups, before.signups), icon: UserRoundPlus, series: { labels: labels.value, data: buckets.map((row) => row.signups) }, comparison },
    { label: t("Activation rate"), value: activation, format: format.percent, delta: change(activation, share(before.activated, before.signups)), icon: Activity, series: { labels: labels.value, data: buckets.map((row) => share(row.activated, row.signups)) }, comparison },
  ]
})
</script>

<template>
  <section :aria-label="t('Analytics')" :class="dashboardStack">
    <Metrics :label="t('Acquisition metrics')" :items="stats" />
    <div :class="dashboardGrid">
      <Panel :title="t('Traffic')" :description="t('Visits and page views across the reporting period')" class="lg:col-span-2">
        <SeriesChart
          :title="t('Traffic')"
          type="area"
          :data="data.buckets.map((row, index) => ({ period: labels[index], visitors: row.visitors, views: row.views }))"
          :config="{ views: { label: t('Page views'), color: 'var(--chart-2)' }, visitors: { label: t('Visitors'), color: 'var(--chart-1)' } }"
          :format-value="format.number"
        />
      </Panel>
      <Panel :title="t('Signup funnel')" :description="t('Conversion from first visit to paid plan')">
        <ol class="flex flex-col gap-4">
          <li v-for="({ key, label }, i) in FUNNEL" :key="key">
            <Meter :value="data.totals[key]" :max="Math.max(1, data.totals.visitors, data.totals[key])" :aria-label="t(label)" :locale="format.locale" class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
              <MeterLabel class="text-[13px] font-medium"><span aria-hidden="true" class="me-2 text-muted-foreground">{{ format.number(i + 1) }}</span>{{ t(label) }}</MeterLabel>
              <span class="flex items-baseline gap-2 text-[12px] tabular-nums">
                <bdi class="text-muted-foreground">{{ format.number(data.totals[key]) }}</bdi>
                <bdi>{{ format.percent(share(data.totals[key], data.totals.visitors)) }}</bdi>
              </span>
              <MeterTrack class="col-span-2"><MeterIndicator class="bg-[var(--chart-1)]" /></MeterTrack>
            </Meter>
          </li>
        </ol>
      </Panel>
    </div>
    <RetentionCohorts :rows="data.cohorts" />
    <div class="grid gap-[var(--fd-gap)] lg:grid-cols-2">
      <Panel v-for="{ key, label, rows } in data.dimensions" :key="key" :title="t(label)" :description="t(key === 'pages' ? 'Page views in this period' : 'Visits in this period')">
        <MixChart v-if="key === 'devices'" :title="t(label)" :items="named(rows)" />
        <RankedList v-else :items="named(rows)" :total="sum(rows, (row) => row.value)" />
      </Panel>
    </div>
  </section>
</template>
