<script lang="ts">
  import { Laptop, Smartphone, Tablet } from "@lucide/svelte"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Chart, type ChartConfig } from "$lib/components/keyframery/chart"
  import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "$lib/components/keyframery/meter"
  import { Skeleton, SkeletonSwap } from "$lib/components/keyframery/skeleton"
  import { Stat, StatChart, StatComparison, StatDelta, StatGroup, StatLabel, StatValue } from "$lib/components/keyframery/stat"
  import { bucketLabel } from "./dashboard-format"
  import { DEVICE_LABEL, SOURCE_LABEL, type Device, type Source } from "./data"
  import { count, percent } from "./format"
  import { icon } from "./kit"
  import { analytics, useStore, type Period } from "./store.svelte"

  let { period, loading }: { period: Period; loading: boolean } = $props()
  const store = useStore()
  const DEVICE_ICON = { mobile: Smartphone, desktop: Laptop, tablet: Tablet }
  let data = $derived(analytics(store.state, period))
  let { now, before } = $derived(data)
  let labels = $derived(data.buckets.map((b) => bucketLabel(period, b.from)))
  let versus = $derived(`vs previous ${period} days`)
  const change = (a: number, b: number) => (b ? (a - b) / b : null)

  let steps = $derived([
    { label: "Sessions", value: now.sessions, delta: change(now.sessions, before.sessions), share: 1, of: "visits to the shop" },
    { label: "Added to cart", value: now.addedToCart, delta: change(now.addedToCart, before.addedToCart), share: now.addedToCart / now.sessions, of: "of sessions" },
    { label: "Reached checkout", value: now.reachedCheckout, delta: change(now.reachedCheckout, before.reachedCheckout), share: now.reachedCheckout / now.sessions, of: "of sessions" },
    { label: "Purchased", value: now.purchased, delta: change(now.purchased, before.purchased), share: now.purchased / now.sessions, of: "of sessions" },
  ])
  let sources = $derived((Object.keys(SOURCE_LABEL) as Source[]).map((k) => ({ key: k, label: SOURCE_LABEL[k], value: now.sources[k] })).sort((a, b) => b.value - a.value))
  let devices = $derived((Object.keys(DEVICE_LABEL) as Device[]).map((k) => ({ key: k, label: DEVICE_LABEL[k], value: now.devices[k], before: before.devices[k] })))
  const sessionsConfig = { sessions: { label: "Sessions", color: "var(--chart-1)" } } satisfies ChartConfig
  const deviceConfig = {
    sessions: { label: "Sessions" },
    mobile: { label: DEVICE_LABEL.mobile, color: "var(--chart-1)" },
    desktop: { label: DEVICE_LABEL.desktop, color: "var(--chart-2)" },
    tablet: { label: DEVICE_LABEL.tablet, color: "var(--chart-4)" },
  } satisfies ChartConfig
</script>

<div class="flex flex-col gap-[var(--br-gap)]">
  <Card class="min-w-0">
    <CardHeader>
      <CardTitle>Sessions</CardTitle>
      <CardDescription>
        Visits to the online store, by {period === 90 ? "week" : "day"}
      </CardDescription>
      <CardAction class="text-end">
        <div class="text-[18px] leading-none font-semibold tracking-tight tabular-nums">
          {#if loading}<Skeleton class="ms-auto h-[18px] w-16" />{:else}{count(now.sessions)}{/if}
        </div>
        <div class="mt-1.5 text-[12px] text-muted-foreground tabular-nums">{percent(data.conversion.value, 2)} converted</div>
      </CardAction>
    </CardHeader>
    <CardContent>
      <SkeletonSwap {loading}>
        {#snippet fallback()}<Skeleton class="h-[16rem] w-full rounded-[12px]" />{/snippet}
        <Chart
          aria-label={`Sessions, last ${period} days`}
          type="area"
          data={data.buckets.map((b, i) => ({ bucket: labels[i], sessions: b.sessions, purchased: b.purchased }))}
          config={sessionsConfig}
          categoryKey="bucket"
          formatValue={(v) => count(v)}
          formatCategory={(c, i) => (period === 30 ? (i % 5 === 0 || i === data.buckets.length - 1 ? c : "") : period === 90 ? c.replace("Week of ", "") : c)}
          class="[--chart-height:16rem]"
        />
      </SkeletonSwap>
    </CardContent>
  </Card>

  <StatGroup aria-label={`From visit to purchase, last ${period} days`}>
    {#each steps as s, i (s.label)}
      <Stat label={s.label} value={s.value} formatValue={count} delta={s.delta} {loading}>
        <StatLabel>
          <span class="me-1.5 text-muted-foreground/70 tabular-nums">{i + 1}</span>
          {s.label}
        </StatLabel>
        <StatValue />
        <StatDelta />
        <StatComparison>{versus}</StatComparison>
        <StatChart class="mt-4">
          <Meter value={Math.round(s.share * 1000) / 10} max={100} aria-label={`${s.label}, share of sessions`} class="flex flex-col gap-1.5">
            <div class="flex items-baseline justify-between gap-2 text-[12px]">
              <MeterLabel class="text-muted-foreground">{i === 0 ? s.of : `${percent(s.share, s.share < 0.1 ? 1 : 0)} ${s.of}`}</MeterLabel>
            </div>
            <MeterTrack><MeterIndicator /></MeterTrack>
          </Meter>
        </StatChart>
      </Stat>
    {/each}
  </StatGroup>

  <div class="grid gap-[var(--br-gap)] lg:grid-cols-5">
    <Card class="min-w-0 lg:col-span-3">
      <CardHeader>
        <CardTitle>Where visitors come from</CardTitle>
        <CardDescription>Sessions by source, last {period} days</CardDescription>
      </CardHeader>
      <CardContent>
        <ul class="flex flex-col gap-4" aria-label="Sessions by source">
          {#each sources as s (s.key)}
            <li>
              <Meter value={s.value} max={now.sessions} aria-label={`${s.label}, sessions`} class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
                <MeterLabel class="text-[13px] font-medium">{s.label}</MeterLabel>
                <span class="flex items-baseline gap-2 text-[12px] tabular-nums">
                  <span class="text-muted-foreground">{loading ? "—" : count(s.value)}</span>
                  <MeterValue class="w-10 text-end font-medium text-foreground">{percent(s.value / now.sessions, 0)}</MeterValue>
                </span>
                <MeterTrack class="col-span-2"><MeterIndicator /></MeterTrack>
              </Meter>
            </li>
          {/each}
        </ul>
      </CardContent>
    </Card>

    <Card class="min-w-0 lg:col-span-2">
      <CardHeader>
        <CardTitle>Devices</CardTitle>
        <CardDescription>What people shop on</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        <SkeletonSwap {loading}>
          {#snippet fallback()}<Skeleton class="mx-auto size-[11rem] rounded-full" />{/snippet}
          <Chart
            aria-label={`Sessions by device, last ${period} days`}
            type="donut"
            data={devices.map((d) => ({ device: d.key, sessions: d.value }))}
            config={deviceConfig}
            categoryKey="device"
            formatValue={(v) => count(v)}
            class="[--chart-height:11rem]"
          />
        </SkeletonSwap>
        <ul class="flex flex-col divide-y divide-border" aria-label="Sessions by device">
          {#each devices as d (d.key)}
            {@const Glyph = DEVICE_ICON[d.key]}
            {@const delta = change(d.value / now.sessions, d.before / before.sessions)}
            <li class="flex items-center gap-3 py-2.5 text-[13px]">
              <span aria-hidden="true" class="size-2.5 shrink-0 rounded-[3px]" style:background={deviceConfig[d.key].color}></span>
              <Glyph {...icon} class="text-muted-foreground" />
              <span class="flex-1 font-medium">{d.label}</span>
              <span class="text-muted-foreground tabular-nums">{count(d.value)}</span>
              <span class="w-12 text-end font-medium tabular-nums">{percent(d.value / now.sessions, 0)}</span>
              <span class="hidden w-14 text-end text-[12px] text-muted-foreground tabular-nums sm:inline">
                {delta === null ? "" : `${delta >= 0 ? "+" : "−"}${(Math.abs(delta) * 100).toFixed(1)}%`}
              </span>
            </li>
          {/each}
        </ul>
      </CardContent>
    </Card>
  </div>
</div>
