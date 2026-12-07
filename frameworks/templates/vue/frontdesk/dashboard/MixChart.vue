<script setup lang="ts">
import { computed } from "vue"

import { Chart, ChartCenter, ChartLegend, ChartMarks, ChartPlot, ChartTooltip, Roll, type ChartConfig } from "@/components/keyframery/chart"

import { type RankedItem, useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import NoRecords from "./NoRecords.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ title: string; items: RankedItem[]; format?: (n: number) => string }>()
const t = useT()
const { number } = useDashboardFormat()
const slices = computed(() => props.items.filter(({ value }) => value > 0))
const config = computed(() => {
  const config: ChartConfig = { label: { label: t("Category") }, value: { label: props.title } }
  for (const [index, item] of slices.value.entries()) {
    config[item.label] = { label: item.label, color: `var(--chart-${index % 5 + 1})` }
  }
  return config
})
</script>

<template>
  <NoRecords v-if="!slices.length">{{ t("No data in this period.") }}</NoRecords>
  <Chart v-else :aria-label="title" type="donut" :data="slices.map((item) => ({ ...item }))" :config="config" category-key="label" :format-value="format ?? number" class="[--chart-height:13rem]">
    <ChartLegend :aria-label="t('Series')" />
    <ChartPlot :points-label="t('Data points')">
      <ChartMarks />
      <ChartCenter v-slot="{ state: point }" dir="ltr"><Roll :text="point.text" /><span dir="auto">{{ point.label ?? t("Total") }}</span></ChartCenter>
      <ChartTooltip :total-label="t('Total')" />
    </ChartPlot>
  </Chart>
</template>
