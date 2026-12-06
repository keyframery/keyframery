"use client"

import { Download } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

import { AnalyticsDashboard, analyticsReport } from "./dashboard-analytics"
import { OverviewDashboard, overviewReport } from "./dashboard-overview"
import { RevenueDashboard, revenueReport, type RevenuePeriod } from "./dashboard-revenue"
import { SalesDashboard, salesReport } from "./dashboard-sales"
import { useDashboardFormat } from "./dashboard-widgets"
import { useT } from "./i18n"
import { csvCell, downloadText, icon, PageHeader, pageStack } from "./kit"
import { linkProps, useRouter } from "./router"
import { can, type Period, range, toaster, useStore } from "./store"

const DASHBOARDS = [
  { id: "overview", label: "Overview", path: "/" },
  { id: "analytics", label: "Analytics", path: "/dashboards/analytics" },
  { id: "sales", label: "CRM / Sales", path: "/dashboards/sales" },
  { id: "revenue", label: "Revenue", path: "/dashboards/revenue" },
] as const

export type DashboardView = typeof DASHBOARDS[number]["id"]

const DAYS = [7, 30, 90] as const
const MONTHS = [3, 12, 24] as const
const PERIOD_LABELS = { 3: "3 months", 7: "7 days", 12: "12 months", 24: "24 months", 30: "30 days", 90: "90 days" } as const

export function Dashboard({ view }: { view: DashboardView }) {
  const t = useT()
  const { state } = useStore()
  const router = useRouter()
  const format = useDashboardFormat()
  const requested = Number(router.query.get("period"))
  const period: Period = DAYS.find((value) => value === requested) ?? 30
  const months: RevenuePeriod = MONTHS.find((value) => value === requested) ?? 12
  const isRevenue = view === "revenue"
  const choices = isRevenue ? MONTHS : DAYS
  const current = DASHBOARDS.find(({ id }) => id === view)!
  const [from, to] = range(period)
  const views = DASHBOARDS.filter(({ path }) => router.canOpen(path))

  const exportCsv = () => {
    const report = {
      overview: () => overviewReport(state, period),
      analytics: () => analyticsReport(state, period),
      sales: () => salesReport(state, period),
      revenue: () => revenueReport(state, months),
    }[view]()
    const rows = [
      ["Section", "Metric", "Item", "Value", "Unit"],
      ...report.map(([section, metric, item, value, unit]) => [section, metric, /^[\s]*[=+@-]/.test(item) ? `'${item}` : item, value, unit]),
    ]
    const filename = `larkspur-${view}-${isRevenue ? `${months}m` : `${period}d`}.csv`
    downloadText(filename, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
    toaster.success(t("Report exported"), { description: filename })
  }

  const destination = (page: typeof DASHBOARDS[number]) => {
    const sameUnits = isRevenue === (page.id === "revenue")
    return page.path + (sameUnits ? `?period=${isRevenue ? months : period}` : "")
  }

  return (
    <div className={pageStack}>
      <PageHeader
        title={t(view === "overview" ? "Dashboard" : current.label)}
        description={isRevenue ? t("Monthly subscription and cash performance") : format.day(from) + " – " + format.date(to - 1)}
        actions={<>
          <SegmentedControl aria-label={t("Reporting period")} className={isRevenue ? "max-sm:[--segmented-control-item-padding:0.5rem]" : undefined} value={String(isRevenue ? months : period)} onValueChange={(value) => value && router.setQuery({ period: value }, { replace: false })}>
            {choices.map((value) => (
              <SegmentedControlItem key={value} value={String(value)}>
                {t(PERIOD_LABELS[value])}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          {can(state, "export:read") && <Button aria-label={t("Export dashboard as CSV")} onClick={exportCsv}><Download {...icon} />{t("Export")}</Button>}
        </>}
      />
      <Tabs value={view} onValueChange={(next) => {
        const page = views.find(({ id }) => id === next)
        if (page && next !== view) router.navigate(destination(page))
      }} className="gap-[var(--fd-section)]">
        <TabsList aria-label={t("Dashboard views")}>
          {views.map((page) => (
            <TabsTab key={page.id} value={page.id} render={<a {...linkProps(router, destination(page))} />}>
              {t(page.id === "sales" ? "Sales" : page.label)}
            </TabsTab>
          ))}
        </TabsList>
        <TabsPanel value={view}>
          {view === "overview" ? <OverviewDashboard period={period} /> :
            view === "analytics" ? <AnalyticsDashboard period={period} /> :
            view === "sales" ? <SalesDashboard period={period} /> : <RevenueDashboard months={months} />}
        </TabsPanel>
      </Tabs>
    </div>
  )
}
