<script lang="ts">
  /* Store figures compare a period with the one before. The active tab lives in the address. */
  import { Download } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "$lib/components/keyframery/tabs"
  import Analytics from "./dashboard-analytics.svelte"
  import Overview from "./dashboard-overview.svelte"
  import { downloadOrdersCsv } from "./export"
  import { day, plural } from "./format"
  import { icon } from "./kit"
  import { useRouter } from "./router.svelte"
  import { range, toaster, useStore, type Period } from "./store.svelte"

  const PERIODS: Period[] = [7, 30, 90]
  const controlRow = "[--segmented-control-height:1.5rem] [--tabs-height:1.75rem]"
  const store = useStore()
  const router = useRouter()
  let period = $derived(store.state.period)
  let tab = $derived(router.query.get("tab") === "analytics" ? "analytics" : "overview")
  let [from, to] = $derived(range(period))
  let loading = $state(false)
  let previous: Period | undefined

  $effect(() => {
    const current = period
    const changed = previous !== undefined && previous !== current
    previous = current
    if (!changed) return
    loading = true
    const speed = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kf-speed")) || 1
    const timer = setTimeout(() => loading = false, 700 * speed)
    return () => clearTimeout(timer)
  })

  function exportCsv() {
    const { rows, name } = downloadOrdersCsv(store.state, period)
    toaster.success(`Exported ${plural(rows, "order")}`, { description: name })
  }
</script>

<div class={`flex flex-col gap-[var(--br-section)] ${controlRow}`}>
  <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div class="flex min-w-0 flex-col gap-1.5">
      <h1 data-page-heading tabindex="-1" class="text-[24px] leading-tight font-semibold tracking-tight outline-none">
        Dashboard
      </h1>
      <p class="text-[13px] text-muted-foreground">
        <span class="tabular-nums">{day(from)} to {day(to - 1)}</span>, compared with the {period} days before
      </p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <SegmentedControl aria-label="Period" value={String(period)} onValueChange={(value) => {
        if (value) store.actions.setPeriod(Number(value) as Period)
      }}>
        {#each PERIODS as p (p)}
          <SegmentedControlItem value={String(p)}>{p} days</SegmentedControlItem>
        {/each}
      </SegmentedControl>
      <Button onclick={exportCsv} aria-label={`Export the last ${period} days of orders as CSV`}>
        <Download {...icon} />
        Export
      </Button>
    </div>
  </div>

  <Tabs value={tab} onValueChange={(v) => router.setQuery({ tab: v === "analytics" ? "analytics" : null })} class="flex flex-col gap-[var(--br-gap)]">
    <TabsList aria-label="Dashboard views" class="self-start">
      <TabsTab value="overview">Overview</TabsTab>
      <TabsTab value="analytics">Analytics</TabsTab>
    </TabsList>
    <TabsPanels>
      <TabsPanel value="overview">
        <Overview {period} {loading} />
      </TabsPanel>
      <TabsPanel value="analytics">
        <Analytics {period} {loading} />
      </TabsPanel>
    </TabsPanels>
  </Tabs>
</div>
