<script setup lang="ts">
import { Laptop, Smartphone, Tablet } from "@lucide/vue"
import { computed } from "vue"

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Chart, type ChartConfig } from "@/components/keyframery/chart"
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@/components/keyframery/meter"
import { Skeleton, SkeletonSwap } from "@/components/keyframery/skeleton"
import { Stat, StatChart, StatComparison, StatDelta, StatGroup, StatLabel, StatValue } from "@/components/keyframery/stat"

import { DEVICE_LABEL, type Device, SOURCE_LABEL, type Source } from "../data"
import { count, percent } from "../format"
import { icon } from "../kit"
import { analytics, type Period, useStore } from "../store"
import { bucketLabel, formatBucket } from "./buckets"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ period: Period; loading: boolean }>()

const { state } = useStore()
const data = computed(() => analytics(state, props.period))
const now = computed(() => data.value.now)
const versus = computed(() => `vs previous ${props.period} days`)
const change = (a: number, b: number) => (b ? (a - b) / b : null)
const steps = computed(() => {
  const { now, before } = data.value
  return [
    { label: "Sessions", value: now.sessions, delta: change(now.sessions, before.sessions), share: 1, of: "visits to the shop" },
    { label: "Added to cart", value: now.addedToCart, delta: change(now.addedToCart, before.addedToCart), share: now.addedToCart / now.sessions, of: "of sessions" },
    { label: "Reached checkout", value: now.reachedCheckout, delta: change(now.reachedCheckout, before.reachedCheckout), share: now.reachedCheckout / now.sessions, of: "of sessions" },
    { label: "Purchased", value: now.purchased, delta: change(now.purchased, before.purchased), share: now.purchased / now.sessions, of: "of sessions" },
  ]
})

const sources = computed(() => (Object.keys(SOURCE_LABEL) as Source[])
  .map((key) => ({ key, label: SOURCE_LABEL[key], value: now.value.sources[key] }))
  .sort((a, b) => b.value - a.value))
const deviceIcons: Record<Device, typeof Smartphone> = { mobile: Smartphone, desktop: Laptop, tablet: Tablet }
const devices = computed(() => {
  const { now, before } = data.value
  return (Object.keys(DEVICE_LABEL) as Device[]).map((key) => ({
    key,
    label: DEVICE_LABEL[key],
    value: now.devices[key],
    delta: change(now.devices[key] / now.sessions, before.devices[key] / before.sessions),
  }))
})
const deviceConfig = {
  sessions: { label: "Sessions" },
  mobile: { label: DEVICE_LABEL.mobile, color: "var(--chart-1)" },
  desktop: { label: DEVICE_LABEL.desktop, color: "var(--chart-2)" },
  tablet: { label: DEVICE_LABEL.tablet, color: "var(--chart-4)" },
} satisfies ChartConfig
const sessionConfig = { sessions: { label: "Sessions", color: "var(--chart-1)" } } satisfies ChartConfig
const sessionChart = computed(() => data.value.buckets.map((b) => ({ bucket: bucketLabel(props.period, b.from), sessions: b.sessions, purchased: b.purchased })))
const deviceChart = computed(() => devices.value.map((d) => ({ device: d.key, sessions: d.value })))
</script>

<template>
  <div class="flex flex-col gap-[var(--br-gap)]">
    <Card class="min-w-0">
      <CardHeader>
        <CardTitle>Sessions</CardTitle>
        <CardDescription>Visits to the online store, by {{ period === 90 ? 'week' : 'day' }}</CardDescription>
        <CardAction class="text-end">
          <div class="text-[18px] leading-none font-semibold tracking-tight tabular-nums">
            <Skeleton v-if="loading" class="ms-auto h-[18px] w-16" />
            <template v-else>{{ count(now.sessions) }}</template>
          </div>
          <div class="mt-1.5 text-[12px] text-muted-foreground tabular-nums">{{ percent(data.conversion.value, 2) }} converted</div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <SkeletonSwap :loading="loading">
          <template #fallback><Skeleton class="h-[16rem] w-full rounded-[12px]" /></template>
          <Chart
            :aria-label="`Sessions, last ${period} days`"
            type="area"
            :data="sessionChart"
            :config="sessionConfig"
            category-key="bucket"
            :format-value="count"
            :format-category="(c, i) => formatBucket(period, c, i, sessionChart.length)"
            class="[--chart-height:16rem]"
          />
        </SkeletonSwap>
      </CardContent>
    </Card>

    <StatGroup :aria-label="`From visit to purchase, last ${period} days`">
      <Stat v-for="(s, i) in steps" :key="s.label" :label="s.label" :value="s.value" :format-value="count" :delta="s.delta" :loading="loading">
        <StatLabel>
          <span class="me-1.5 text-muted-foreground/70 tabular-nums">{{ i + 1 }}</span> {{ s.label }}
        </StatLabel>
        <StatValue />
        <StatDelta />
        <StatComparison>{{ versus }}</StatComparison>
        <StatChart class="mt-4">
          <Meter :value="Math.round(s.share * 1000) / 10" :max="100" :aria-label="`${s.label}, share of sessions`" class="flex flex-col gap-1.5">
            <div class="flex items-baseline justify-between gap-2 text-[12px]">
              <MeterLabel class="text-muted-foreground">{{ i === 0 ? s.of : `${percent(s.share, s.share < 0.1 ? 1 : 0)} ${s.of}` }}</MeterLabel>
            </div>
            <MeterTrack><MeterIndicator /></MeterTrack>
          </Meter>
        </StatChart>
      </Stat>
    </StatGroup>

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-5">
      <Card class="min-w-0 lg:col-span-3">
        <CardHeader>
          <CardTitle>Where visitors come from</CardTitle>
          <CardDescription>Sessions by source, last {{ period }} days</CardDescription>
        </CardHeader>
        <CardContent>
          <ul class="flex flex-col gap-4" aria-label="Sessions by source">
            <li v-for="s in sources" :key="s.key">
              <Meter :value="s.value" :max="now.sessions" :aria-label="`${s.label}, sessions`" class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
                <MeterLabel class="text-[13px] font-medium">{{ s.label }}</MeterLabel>
                <span class="flex items-baseline gap-2 text-[12px] tabular-nums">
                  <span class="text-muted-foreground">{{ loading ? '—' : count(s.value) }}</span>
                  <MeterValue class="w-10 text-end font-medium text-foreground">{{ percent(s.value / now.sessions, 0) }}</MeterValue>
                </span>
                <MeterTrack class="col-span-2"><MeterIndicator /></MeterTrack>
              </Meter>
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card class="min-w-0 lg:col-span-2">
        <CardHeader>
          <CardTitle>Devices</CardTitle>
          <CardDescription>What people shop on</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-col gap-4">
          <SkeletonSwap :loading="loading">
            <template #fallback><Skeleton class="mx-auto size-[11rem] rounded-full" /></template>
            <Chart
              :aria-label="`Sessions by device, last ${period} days`"
              type="donut"
              :data="deviceChart"
              :config="deviceConfig"
              category-key="device"
              :format-value="count"
              class="[--chart-height:11rem]"
            />
          </SkeletonSwap>
          <ul class="flex flex-col divide-y divide-border" aria-label="Sessions by device">
            <li v-for="d in devices" :key="d.key" class="flex items-center gap-3 py-2.5 text-[13px]">
              <span aria-hidden="true" class="size-2.5 shrink-0 rounded-[3px]" :style="{ background: deviceConfig[d.key].color }" />
              <component :is="deviceIcons[d.key]" v-bind="icon" class="text-muted-foreground" />
              <span class="flex-1 font-medium">{{ d.label }}</span>
              <span class="text-muted-foreground tabular-nums">{{ count(d.value) }}</span>
              <span class="w-12 text-end font-medium tabular-nums">{{ percent(d.value / now.sessions, 0) }}</span>
              <span class="hidden w-14 text-end text-[12px] text-muted-foreground tabular-nums sm:inline">{{ d.delta === null ? '' : `${d.delta >= 0 ? '+' : '−'}${(Math.abs(d.delta) * 100).toFixed(1)}%` }}</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
