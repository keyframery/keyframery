<script setup lang="ts">
/* Chart measures its plot and thins the labels at narrow widths. Every other prop goes to Chart; a class
   given here replaces the default height, as React's props spread after it. The legend and the category
   column of the chart's table are named in the reader's language. */
import { computed, useAttrs } from "vue"

import { Chart, ChartCursor, ChartGrid, ChartLegend, ChartMarks, ChartPlot, ChartTooltip, ChartXAxis, ChartYAxis, type ChartConfig } from "@/components/keyframery/chart"

import { useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import NoRecords from "./NoRecords.vue"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  title: string
  data?: Record<string, unknown>[]
  formatTick?: (value: number) => string
  categoryKey?: string
  config?: ChartConfig
}>(), { data: () => [], categoryKey: "period" })
const t = useT()
const { compact } = useDashboardFormat()
const attrs = useAttrs()
const rest = computed(() => {
  const { class: className, ...others } = attrs
  return { ...others, class: className ?? "[--chart-height:14rem] sm:[--chart-height:18rem]" }
})
const config = computed<ChartConfig>(() => ({
  ...props.config,
  [props.categoryKey]: props.config?.[props.categoryKey] ?? { label: t(props.categoryKey === "period" ? "Reporting period" : "Category") },
}))
</script>

<template>
  <NoRecords v-if="data.length === 0">{{ t("No data in this period.") }}</NoRecords>
  <Chart
    v-else
    :aria-label="title"
    dir="ltr"
    :category-key="categoryKey"
    :config="config"
    :data="data"
    :format-tick="formatTick ?? compact"
    v-bind="rest"
  >
    <template #default="scope">
      <slot v-if="$slots.default" v-bind="scope ?? {}" />
      <template v-else>
        <ChartLegend v-if="scope.state.series.length > 1" :aria-label="t('Series')" />
        <ChartYAxis />
        <ChartPlot :points-label="t('Data points')">
          <ChartGrid />
          <ChartCursor />
          <ChartMarks />
          <ChartTooltip :total-label="t('Total')" />
        </ChartPlot>
        <ChartXAxis />
      </template>
    </template>
  </Chart>
</template>
