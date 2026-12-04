<script lang="ts">
  import { Receipt, RotateCcw, ShoppingBag, Wallet } from "@lucide/svelte"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Chart, type ChartConfig } from "$lib/components/keyframery/chart"
  import { Skeleton, SkeletonSwap } from "$lib/components/keyframery/skeleton"
  import { Sparkline } from "$lib/components/keyframery/sparkline"
  import { Stat, StatChart, StatComparison, StatDelta, StatGroup, StatIcon, StatLabel, StatValue } from "$lib/components/keyframery/stat"
  import BestSellers from "./dashboard-best-sellers.svelte"
  import { bucketLabel } from "./dashboard-format"
  import RecentOrders from "./dashboard-recent-orders.svelte"
  import StockToWatch from "./dashboard-stock-to-watch.svelte"
  import { count, money, moneyShort, moneyWhole, percent, plural } from "./format"
  import { CHANNEL_LABEL, overview, useStore, type Period } from "./store.svelte"

  let { period, loading }: { period: Period; loading: boolean } = $props()
  const store = useStore()
  let data = $derived(overview(store.state, period))
  let labels = $derived(data.buckets.map((b) => bucketLabel(period, b.from)))
  let versus = $derived(`vs previous ${period} days`)

  let stats = $derived([
    { label: "Revenue", icon: Wallet, value: data.revenue, format: moneyWhole, series: data.buckets.map((b) => b.revenue / 100), daily: (v: number) => moneyWhole(v * 100) },
    { label: "Orders", icon: ShoppingBag, value: data.orders, format: count, series: data.buckets.map((b) => b.orders), daily: (v: number) => plural(v, "order") },
    { label: "Average order", icon: Receipt, value: data.average, format: money, series: data.buckets.map((b) => b.average / 100), daily: (v: number) => money(v * 100) },
    { label: "Refund rate", icon: RotateCcw, value: data.refundRate, format: (v: number) => percent(v), series: data.buckets.map((b) => b.refundRate), daily: (v: number) => percent(v), downIsGood: true },
  ])
  let chartData = $derived(data.buckets.map((b) => ({
    bucket: bucketLabel(period, b.from),
    online: Math.round(b.byChannel.online / 100),
    marketplace: Math.round(b.byChannel.marketplace / 100),
    wholesale: Math.round(b.byChannel.wholesale / 100),
  })))
  const chartConfig = {
    online: { label: CHANNEL_LABEL.online, color: "var(--chart-1)" },
    marketplace: { label: CHANNEL_LABEL.marketplace, color: "var(--chart-2)" },
    wholesale: { label: CHANNEL_LABEL.wholesale, color: "var(--chart-4)" },
  } satisfies ChartConfig

  /* The chart's own geometry: an axis column, bars on a baseline, the legend on top. */
  const heights = [52, 64, 48, 70, 58, 76, 61, 68, 55, 72, 66, 80, 59, 74, 63]
</script>

{#snippet chartSkeleton(bars: number)}
  <div aria-hidden="true" class="flex h-[18rem] flex-col gap-3">
    <div class="flex justify-center gap-4 pt-1">
      <Skeleton class="h-3 w-24" />
      <Skeleton class="h-3 w-24" />
      <Skeleton class="h-3 w-20" />
    </div>
    <div class="flex min-h-0 flex-1 items-end gap-[3%] border-b border-border ps-10 pb-px">
      {#each Array(Math.min(bars, 30)) as _, i (i)}
        <Skeleton class="flex-1 rounded-b-none" style={`height:${heights[i % heights.length]}%`} />
      {/each}
    </div>
    <div class="h-3"></div>
  </div>
{/snippet}

<div class="flex flex-col gap-[var(--br-gap)]">
  <StatGroup aria-label={`Store, last ${period} days`}>
    {#each stats as s (s.label)}
      <Stat label={s.label} value={s.value.value} formatValue={s.format} delta={s.value.delta} downIsGood={s.downIsGood} {loading}>
        <StatLabel />
        <StatIcon>
          <s.icon />
        </StatIcon>
        <StatValue />
        <StatDelta />
        <StatComparison>{versus}</StatComparison>
        <StatChart>
          <Sparkline type="area" data={s.series} {labels} label={`${s.label} per ${period === 90 ? "week" : "day"}`} period={`last ${period} days`} formatValue={s.daily} downIsGood={s.downIsGood} />
        </StatChart>
      </Stat>
    {/each}
  </StatGroup>

  <div class="grid gap-[var(--br-gap)] lg:grid-cols-3">
    <Card class="min-w-0 lg:col-span-2">
      <CardHeader>
        <CardTitle>Revenue by channel</CardTitle>
        <CardDescription>
          Net of refunds, by {period === 90 ? "week" : "day"}, in euros
        </CardDescription>
        <CardAction class="text-end">
          <div class="text-[18px] leading-none font-semibold tracking-tight tabular-nums">
            {#if loading}<Skeleton class="ms-auto h-[18px] w-20" />{:else}{moneyWhole(data.revenue.value)}{/if}
          </div>
          <div class="mt-1.5 text-[12px] text-muted-foreground">{plural(data.orders.value, "order")}</div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <SkeletonSwap {loading}>
          {#snippet fallback()}{@render chartSkeleton(chartData.length)}{/snippet}
          <Chart
            aria-label={`Revenue by channel, last ${period} days`}
            type="bar"
            stacked
            data={chartData}
            config={chartConfig}
            categoryKey="bucket"
            categoryGap={period === 7 ? 0.45 : period === 30 ? 0.3 : 0.35}
            formatValue={(v) => moneyWhole(v * 100)}
            formatTick={(v) => moneyShort(v * 100)}
            formatCategory={(c, i) => (period === 30 ? (i % 5 === 0 || i === chartData.length - 1 ? c : "") : period === 90 ? c.replace("Week of ", "") : c)}
            class="[--chart-height:18rem]"
          />
        </SkeletonSwap>
      </CardContent>
    </Card>

    <BestSellers rows={data.bestSellers} {labels} {period} {loading} />
  </div>

  <div class="grid gap-[var(--br-gap)] xl:grid-cols-3">
    <div class="min-w-0 xl:col-span-2">
      <RecentOrders orders={data.recent} />
    </div>
    <StockToWatch />
  </div>
</div>
