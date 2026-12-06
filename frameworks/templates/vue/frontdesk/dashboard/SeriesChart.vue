<script setup lang="ts">
/* Chart measures its plot and thins the labels at narrow widths. Every other prop goes to Chart; a class
   given here replaces the default height, as React's props spread after it. */
import { computed, useAttrs } from "vue"

import { Chart } from "@/components/keyframery/chart"

import { useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import NoRecords from "./NoRecords.vue"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ title: string; data?: Record<string, unknown>[]; formatTick?: (value: number) => string }>(), { data: () => [] })
const t = useT()
const { compact } = useDashboardFormat()
const attrs = useAttrs()
const rest = computed(() => {
  const { class: className, ...others } = attrs
  return { ...others, class: className ?? "[--chart-height:14rem] sm:[--chart-height:18rem]" }
})
</script>

<template>
  <NoRecords v-if="data.length === 0">{{ t("No data in this period.") }}</NoRecords>
  <Chart
    v-else
    :aria-label="title"
    dir="ltr"
    category-key="period"
    :data="data"
    :format-tick="formatTick ?? compact"
    v-bind="rest"
  >
    <template v-if="$slots.default" #default><slot /></template>
  </Chart>
</template>
