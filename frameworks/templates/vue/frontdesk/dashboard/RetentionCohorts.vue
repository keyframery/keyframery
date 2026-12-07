<script setup lang="ts">
import { computed } from "vue"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { analyticsData } from "../dashboard-analytics"
import { NoRecords, Panel, useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"

const props = defineProps<{ rows: ReturnType<typeof analyticsData>["cohorts"] }>()
const t = useT()
const format = useDashboardFormat()
const weeks = computed(() => Array.from({ length: Math.max(0, ...props.rows.map((row) => row.weeks.length)) }, (_, i) => i))
const tint = (rate: number) => `color-mix(in oklab, var(--chart-1) ${Math.min(32, 8 + rate * .24)}%, transparent)`
</script>

<template>
  <Panel :title="t('Retention cohorts')" :description="t('Weekly return rate by signup month')">
    <NoRecords v-if="rows.length === 0">{{ t("No cohorts recorded yet.") }}</NoRecords>
    <div v-else role="region" :aria-label="t('Retention cohorts')" tabindex="0" class="max-w-full overflow-x-auto rounded-[8px] focus-visible:outline-2 focus-visible:outline-ring [&>[data-slot=table-container]]:w-max [&>[data-slot=table-container]]:min-w-full">
      <Table :aria-label="t('Retention cohorts')" class="w-full min-w-[32rem] [--table-height:2.5rem] [--table-padding:0.4rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Signup month") }}</TableHead>
            <TableHead class="text-end">{{ t("Accounts") }}</TableHead>
            <TableHead v-for="i in weeks" :key="i" class="text-center">{{ t("Week") }} {{ format.number(i) }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="cohort in rows" :key="cohort.month">
            <TableCell class="text-start font-medium">
              <template #render="{ props: cell }"><th v-bind="cell" scope="row">{{ format.month(cohort.month) }}</th></template>
            </TableCell>
            <TableCell class="text-end text-muted-foreground">{{ format.number(cohort.size) }}</TableCell>
            <TableCell v-for="i in weeks" :key="i" class="text-center">
              <span v-if="cohort.weeks[i] == null" class="text-muted-foreground">—</span>
              <span v-else class="block rounded-[6px] px-2 py-1" :style="{ background: tint(cohort.weeks[i]) }">{{ format.percent(cohort.weeks[i] / 100) }}</span>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Panel>
</template>
