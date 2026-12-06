<script lang="ts" module>
  import type { Component } from "svelte"

  import AnalyticsDashboard from "./dashboard-analytics.svelte"
  import { analyticsReport } from "./dashboard-analytics"
  import OverviewDashboard from "./dashboard-overview.svelte"
  import { overviewReport } from "./dashboard-overview"
  import RevenueDashboard from "./dashboard-revenue.svelte"
  import { revenueReport, type RevenuePeriod } from "./dashboard-revenue"
  import SalesDashboard from "./dashboard-sales.svelte"
  import { salesReport } from "./dashboard-sales"
  import type { ReportRow } from "./dashboard-widgets"
  import type { Period, State } from "./store"

  const DASHBOARDS = [
    { id: "overview", label: "Overview", path: "/" },
    { id: "analytics", label: "Analytics", path: "/dashboards/analytics" },
    { id: "sales", label: "CRM / Sales", path: "/dashboards/sales" },
    { id: "revenue", label: "Revenue", path: "/dashboards/revenue" },
  ] as const

  export type DashboardView = typeof DASHBOARDS[number]["id"]
  /* Each view and its CSV report. */
  const VIEWS: Record<DashboardView, { component: Component<any>; report: (state: State, period: Period, months: RevenuePeriod) => ReportRow[] }> = {
    overview: { component: OverviewDashboard, report: (state, period) => overviewReport(state, period) },
    analytics: { component: AnalyticsDashboard, report: analyticsReport },
    sales: { component: SalesDashboard, report: salesReport },
    revenue: { component: RevenueDashboard, report: (state, _period, months) => revenueReport(state, months) },
  }

  const DAYS = [7, 30, 90] as const
  const MONTHS = [3, 12, 24] as const
  const PERIOD_LABELS = { 3: "3 months", 7: "7 days", 12: "12 months", 24: "24 months", 30: "30 days", 90: "90 days" } as const
</script>

<script lang="ts">
  import { Download } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Tabs, TabsList, TabsPanel, TabsTab } from "$lib/components/keyframery/tabs"

  import { dashboardFormat } from "./dashboard-widgets"
  import { useT } from "./i18n"
  import { csvCell, downloadText, icon, PageHeader, pageStack } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, range, toaster, useStore } from "./store.svelte"

  let { view }: { view: DashboardView } = $props()
  const t = useT()
  const store = useStore()
  const router = useRouter()
  let format = $derived(dashboardFormat(store.state.appearance.language))
  let requested = $derived(Number(router.query.get("period")))
  let period: Period = $derived(DAYS.find((value) => value === requested) ?? 30)
  let months: RevenuePeriod = $derived(MONTHS.find((value) => value === requested) ?? 12)
  let isRevenue = $derived(view === "revenue")
  let choices = $derived(isRevenue ? MONTHS : DAYS)
  let current = $derived(DASHBOARDS.find(({ id }) => id === view)!)
  let bounds = $derived(range(period))
  let views = $derived(DASHBOARDS.filter(({ path }) => router.canOpen(path)))
  let View = $derived(VIEWS[view].component)

  const exportCsv = () => {
    const report = VIEWS[view].report(store.state, period, months)
    const rows = [
      ["Section", "Metric", "Item", "Value", "Unit"],
      ...report,
    ]
    const filename = `larkspur-${view}-${isRevenue ? `${months}m` : `${period}d`}.csv`
    downloadText(filename, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
    toaster.success(t("Report exported"), { description: filename })
  }

  const destination = (page: typeof DASHBOARDS[number]) => {
    const sameUnits = isRevenue === (page.id === "revenue")
    return page.path + (sameUnits ? `?period=${isRevenue ? months : period}` : "")
  }
</script>

<div class={pageStack}>
  <PageHeader
    title={t(view === "overview" ? "Dashboard" : current.label)}
    description={isRevenue ? t("Monthly subscription and cash performance") : format.day(bounds[0]) + " – " + format.date(bounds[1] - 1)}
  >
    {#snippet actions()}
      <SegmentedControl aria-label={t("Reporting period")} class={isRevenue ? "max-sm:[--segmented-control-item-padding:0.5rem]" : undefined} value={String(isRevenue ? months : period)} onValueChange={(value) => { if (value) router.setQuery({ period: String(value) }, { replace: false }) }}>
        {#each choices as value (value)}
          <SegmentedControlItem value={String(value)}>
            {t(PERIOD_LABELS[value])}
          </SegmentedControlItem>
        {/each}
      </SegmentedControl>
      {#if can(store.state, "export:read")}<Button aria-label={t("Export dashboard as CSV")} onclick={exportCsv}><Download {...icon} />{t("Export")}</Button>{/if}
    {/snippet}
  </PageHeader>
  <Tabs value={view} onValueChange={(next) => {
    const page = views.find(({ id }) => id === next)
    if (page && next !== view) router.navigate(destination(page))
  }} class="gap-[var(--fd-section)]">
    <TabsList aria-label={t("Dashboard views")}>
      {#each views as page (page.id)}
        {@const link = linkProps(router, destination(page))}
        <TabsTab value={page.id} onclick={link.onclick}>
          {#snippet render({ props, children, state })}
            <a {...props} href={link.href}>{@render children?.(state)}</a>
          {/snippet}
          {t(page.id === "sales" ? "Sales" : page.label)}
        </TabsTab>
      {/each}
    </TabsList>
    <TabsPanel value={view}>
      {#if view === "revenue"}
        <View {months} />
      {:else}
        <View {period} />
      {/if}
    </TabsPanel>
  </Tabs>
</div>
