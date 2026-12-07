<script setup lang="ts">
import { usePart } from "@ui-sdk/vue/primitive"
import { h } from "vue"

import { chart, ChartTick } from "@/components/keyframery/chart"

// Each label uses one bidi text run so Arabic letters join and its deal count stays in order.
const renderAxis = usePart(chart, "y-axis", undefined, () => ({
  class: "relative grid min-h-0 min-w-0 [grid-area:y] pr-3 text-end",
}), {
  tag: "div",
  children: ({ ticks }) => ticks.map(({ key, label }) => h(ChartTick, {
    key,
    axis: "y",
    value: key,
    class: "justify-self-end text-[11px] leading-[1.3] text-muted-foreground tabular-nums",
  }, () => h("bdi", label))),
})
</script>

<template>
  <component :is="renderAxis" />
</template>
