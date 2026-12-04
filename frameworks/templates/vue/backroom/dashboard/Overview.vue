<script setup lang="ts">
import { Receipt, RotateCcw, ShoppingBag, Wallet } from "@lucide/vue"
import { computed } from "vue"

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Chart, type ChartConfig } from "@/components/keyframery/chart"
import { Skeleton, SkeletonSwap } from "@/components/keyframery/skeleton"
import { Sparkline } from "@/components/keyframery/sparkline"
import { Stat, StatChart, StatComparison, StatDelta, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/keyframery/stat"

import { count, money, moneyShort, moneyWhole, percent, plural } from "../format"
import { CHANNEL_LABEL, overview, type Period, useStore } from "../store"
import BestSellers from "./BestSellers.vue"
import { bucketLabel, formatBucket } from "./buckets"
import ChartSkeleton from "./ChartSkeleton.vue"
import RecentOrders from "./RecentOrders.vue"
import StockToWatch from "./StockToWatch.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ period: Period; loading: boolean }>()

const { state } = useStore()
const data = computed(() => overview(state, props.period))
const labels = computed(() => data.value.buckets.map((bucket) => bucketLabel(props.period, bucket.from)))
const versus = computed(() => `vs previous ${props.period} days`)
const stats = computed(() => {
  const now = data.value
  return [
    { label: "Revenue", icon: Wallet, value: now.revenue, format: moneyWhole, series: now.buckets.map((b) => b.revenue / 100), daily: (v: number) => moneyWhole(v * 100) },
    { label: "Orders", icon: ShoppingBag, value: now.orders, format: count, series: now.buckets.map((b) => b.orders), daily: (v: number) => plural(v, "order") },
    { label: "Average order", icon: Receipt, value: now.average, format: money, series: now.buckets.map((b) => b.average / 100), daily: (v: number) => money(v * 100) },
    { label: "Refund rate", icon: RotateCcw, value: now.refundRate, format: (v: number) => percent(v), series: now.buckets.map((b) => b.refundRate), daily: (v: number) => percent(v), downIsGood: true },
  ]
})
const chartData = computed(() => data.value.buckets.map((b, i) => ({
  bucket: labels.value[i],
  online: Math.round(b.byChannel.online / 100),
  marketplace: Math.round(b.byChannel.marketplace / 100),
  wholesale: Math.round(b.byChannel.wholesale / 100),
})))
const chartConfig = {
  online: { label: CHANNEL_LABEL.online, color: "var(--chart-1)" },
  marketplace: { label: CHANNEL_LABEL.marketplace, color: "var(--chart-2)" },
  wholesale: { label: CHANNEL_LABEL.wholesale, color: "var(--chart-4)" },
} satisfies ChartConfig
</script>

<template>
  <div class="flex flex-col gap-[var(--br-gap)]">
    <StatGroup :aria-label="`Store, last ${period} days`">
      <Stat v-for="s in stats" :key="s.label" :label="s.label" :value="s.value.value" :format-value="s.format" :delta="s.value.delta" :down-is-good="s.downIsGood" :loading="loading">
        <StatLabel />
        <StatIcon><component :is="s.icon" /></StatIcon>
        <StatValue />
        <StatDelta />
        <StatComparison>{{ versus }}</StatComparison>
        <StatChart>
          <Sparkline type="area" :data="s.series" :labels="labels" :label="`${s.label} per ${period === 90 ? 'week' : 'day'}`" :period="`last ${period} days`" :format-value="s.daily" :down-is-good="s.downIsGood" />
        </StatChart>
      </Stat>
    </StatGroup>

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-3">
      <Card class="min-w-0 lg:col-span-2">
        <CardHeader>
          <CardTitle>Revenue by channel</CardTitle>
          <CardDescription>Net of refunds, by {{ period === 90 ? 'week' : 'day' }}, in euros</CardDescription>
          <CardAction class="text-end">
            <div class="text-[18px] leading-none font-semibold tracking-tight tabular-nums">
              <Skeleton v-if="loading" class="ms-auto h-[18px] w-20" />
              <template v-else>{{ moneyWhole(data.revenue.value) }}</template>
            </div>
            <div class="mt-1.5 text-[12px] text-muted-foreground">{{ plural(data.orders.value, 'order') }}</div>
          </CardAction>
        </CardHeader>
        <CardContent>
          <SkeletonSwap :loading="loading">
            <template #fallback><ChartSkeleton :bars="chartData.length" /></template>
            <Chart
              :aria-label="`Revenue by channel, last ${period} days`"
              type="bar"
              stacked
              :data="chartData"
              :config="chartConfig"
              category-key="bucket"
              :category-gap="period === 7 ? 0.45 : period === 30 ? 0.3 : 0.35"
              :format-value="(v) => moneyWhole(v * 100)"
              :format-tick="(v) => moneyShort(v * 100)"
              :format-category="(c, i) => formatBucket(period, c, i, chartData.length)"
              class="[--chart-height:18rem]"
            />
          </SkeletonSwap>
        </CardContent>
      </Card>
      <BestSellers :rows="data.bestSellers" :labels="labels" :period="period" :loading="loading" />
    </div>

    <div class="grid gap-[var(--br-gap)] xl:grid-cols-3">
      <div class="min-w-0 xl:col-span-2"><RecentOrders :orders="data.recent" /></div>
      <StockToWatch />
    </div>
  </div>
</template>
