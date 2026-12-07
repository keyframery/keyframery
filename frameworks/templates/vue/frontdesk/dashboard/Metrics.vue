<script setup lang="ts">
import { ArrowUpRight } from "@lucide/vue"

import { Sparkline, SparklinePlot } from "@/components/keyframery/sparkline"
import { Roll, Stat, StatChart, StatComparison, StatDelta, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/keyframery/stat"

import { type Metric, useDashboardFormat } from "../dashboard-widgets"
import { fill } from "../format"
import { useT } from "../i18n"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; items: Metric[] }>()
const t = useT()
const { percent } = useDashboardFormat()
// Keep the Arabic grouping and decimal marks in the same bidi run as their digits.
const arabicNumber = /[٠-٩]/
const unmark = (text: string) => text.replace(/\u061c/g, "")
/* The sparkline's points are named with the metric and its trend, in the reader's language. */
const pointsLabel = (label: string, state: { trend: string; change: number; empty: boolean }) => `${label} · ${
  state.empty ? t("No data in this period.") : state.trend === "flat" ? t("No change")
    : fill(t(state.trend === "up" ? "Up {percent}" : "Down {percent}"), { percent: percent(Math.abs(state.change)) })}`
</script>

<template>
  <StatGroup :aria-label="label" :style="{ '--stat-group-columns': Math.max(1, items.length) }">
    <Stat v-for="item in items" :key="item.label" :label="item.label" :value="item.value" :format-value="item.format" :delta="item.delta" :down-is-good="item.downIsGood">
      <StatLabel class="whitespace-normal">{{ item.label }}</StatLabel>
      <StatIcon class="-me-1 ms-auto rtl:mr-0 rtl:ml-0"><component :is="item.icon" v-bind="icon" /></StatIcon>
      <StatValue v-slot="{ state: point }"><bdi dir="ltr"><span v-if="arabicNumber.test(point.text)" class="tabular-nums" :class="point.text.includes('٪') && '[unicode-bidi:isolate-override]'">{{ unmark(point.text) }}</span><Roll v-else :text="point.text" /></bdi></StatValue>
      <StatDelta v-if="item.delta != null" v-slot="{ state }">
        <ArrowUpRight aria-hidden="true" />
        <span class="sr-only">{{ state.trend === "up" ? t("Increase") : state.trend === "down" ? t("Decrease") : t("No change") }} </span>
        <bdi dir="ltr"><span v-if="t.language === 'ar'" class="tabular-nums [unicode-bidi:isolate-override]">{{ unmark(percent(Math.abs(item.delta ?? 0))) }}</span><Roll v-else :text="percent(Math.abs(item.delta ?? 0))" /></bdi>
      </StatDelta>
      <StatComparison v-if="item.comparison" class="whitespace-normal">{{ item.comparison }}</StatComparison>
      <StatChart v-if="item.series">
        <Sparkline :type="item.series.type ?? 'area'" :data="item.series.data" :labels="item.series.labels" :label="item.series.label ?? item.label" :format-value="item.format" :down-is-good="item.downIsGood" :aria-label="item.series.label ?? item.label">
          <template #default="{ state }"><SparklinePlot :points-label="pointsLabel(item.series.label ?? item.label, state)" /></template>
        </Sparkline>
      </StatChart>
    </Stat>
  </StatGroup>
</template>
