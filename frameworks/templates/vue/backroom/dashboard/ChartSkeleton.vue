<script setup lang="ts">
import { Skeleton } from "@/components/keyframery/skeleton"

defineOptions({ inheritAttrs: false })
defineProps<{ bars: number }>()

/* The chart's own geometry: an axis column, bars on a baseline, the legend on top. */
const heights = [52, 64, 48, 70, 58, 76, 61, 68, 55, 72, 66, 80, 59, 74, 63]
</script>

<template>
  <div aria-hidden="true" class="flex h-[18rem] flex-col gap-3">
    <div class="flex justify-center gap-4 pt-1">
      <Skeleton class="h-3 w-24" />
      <Skeleton class="h-3 w-24" />
      <Skeleton class="h-3 w-20" />
    </div>
    <div class="flex min-h-0 flex-1 items-end gap-[3%] border-b border-border ps-10 pb-px">
      <Skeleton v-for="i in Math.min(bars, 30)" :key="i" class="flex-1 rounded-b-none" :style="{ height: `${heights[(i - 1) % heights.length]}%` }" />
    </div>
    <div class="h-3" />
  </div>
</template>
