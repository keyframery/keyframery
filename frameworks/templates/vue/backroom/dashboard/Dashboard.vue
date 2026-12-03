<script setup lang="ts">
import { Download } from "@lucide/vue"
import { computed, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/keyframery/tabs"

import { downloadOrdersCsv } from "../export"
import { day, plural } from "../format"
import { icon } from "../kit"
import { useRouter } from "../router"
import { type Period, range, useStore } from "../store"
import Overview from "./Overview.vue"
import Analytics from "./Analytics.vue"

defineOptions({ inheritAttrs: false })

const { state, actions, toaster } = useStore()
const router = useRouter()
const periods: Period[] = [7, 30, 90]
const period = computed(() => state.period)
const tab = computed(() => router.query.get("tab") === "analytics" ? "analytics" : "overview")
const dates = computed(() => range(period.value))

/* Show the placeholders at the content's own size after a period change. */
const loading = ref(false)
watch(period, (_, __, onCleanup) => {
  loading.value = true
  const speed = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kf-speed")) || 1
  const timer = setTimeout(() => { loading.value = false }, 700 * speed)
  onCleanup(() => clearTimeout(timer))
})

function exportCsv() {
  const { rows, name } = downloadOrdersCsv(state, period.value)
  toaster.success(`Exported ${plural(rows, "order")}`, { description: name })
}
</script>

<template>
  <div class="flex flex-col gap-[var(--br-section)] [--segmented-control-height:1.5rem] [--tabs-height:1.75rem]">
    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div class="flex min-w-0 flex-col gap-1.5">
        <h1 data-page-heading tabindex="-1" class="text-[24px] leading-tight font-semibold tracking-tight outline-none">Dashboard</h1>
        <p class="text-[13px] text-muted-foreground">
          <span class="tabular-nums">{{ day(dates[0]) }} to {{ day(dates[1] - 1) }}</span>, compared with the {{ period }} days before
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Period" :value="String(period)" @value-change="(value) => value && actions.setPeriod(Number(value) as Period)">
          <SegmentedControlItem v-for="p in periods" :key="p" :value="String(p)">{{ p }} days</SegmentedControlItem>
        </SegmentedControl>
        <Button :aria-label="`Export the last ${period} days of orders as CSV`" @click="exportCsv">
          <Download v-bind="icon" /> Export
        </Button>
      </div>
    </div>
    <Tabs :value="tab" class="flex flex-col gap-[var(--br-gap)]" @value-change="(value) => router.setQuery({ tab: value === 'analytics' ? 'analytics' : null })">
      <TabsList aria-label="Dashboard views" class="self-start">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="analytics">Analytics</TabsTab>
      </TabsList>
      <TabsPanels>
        <TabsPanel value="overview"><Overview :period="period" :loading="loading" /></TabsPanel>
        <TabsPanel value="analytics"><Analytics :period="period" :loading="loading" /></TabsPanel>
      </TabsPanels>
    </Tabs>
  </div>
</template>
