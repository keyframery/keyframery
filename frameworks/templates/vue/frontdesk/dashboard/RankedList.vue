<script setup lang="ts">
import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@/components/keyframery/meter"

import { type RankedItem, share, useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import NoRecords from "./NoRecords.vue"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ items: RankedItem[]; total: number; format?: (n: number) => string; top?: number }>(), { top: 6 })
const t = useT()
const formats = useDashboardFormat()
const { number, percent } = formats
</script>

<template>
  <NoRecords v-if="items.slice(0, top).length === 0">{{ t("No data in this period.") }}</NoRecords>
  <ul v-else class="flex flex-col gap-4">
    <li v-for="{ label, value } in items.slice(0, top)" :key="label">
      <Meter :value="value" :max="Math.max(1, total, value)" :aria-label="label" :locale="formats.locale" class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
        <MeterLabel class="truncate text-[13px] font-medium" :title="label"><bdi>{{ label }}</bdi></MeterLabel>
        <div class="flex items-baseline gap-2 text-[12px] tabular-nums">
          <span class="text-muted-foreground">{{ (format ?? number)(value) }}</span>
          <span class="min-w-[2.5rem] text-end font-medium">{{ percent(share(value, total)) }}</span>
        </div>
        <MeterTrack class="col-span-2 [--meter-fill:var(--chart-1)]"><MeterIndicator /></MeterTrack>
      </Meter>
    </li>
  </ul>
</template>
