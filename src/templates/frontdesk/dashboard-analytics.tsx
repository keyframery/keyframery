"use client"

import { Activity, Eye, MousePointer2, UserRoundPlus } from "lucide-react"

import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@/components/ui/meter"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { summarizeTraffic, type Language } from "./data"
import { analyticsDimensionStrings } from "./dashboard-strings"
import { change, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, RankedList, type ReportRow, SeriesChart, share, sum, useDashboardFormat } from "./dashboard-widgets"
import { useT } from "./i18n"
import { inRange, type Period, range, type State, useStore } from "./store"

const FUNNEL = [
  { key: "visitors", label: "Visited" },
  { key: "signups", label: "Signed up" },
  { key: "activated", label: "Activated" },
  { key: "trials", label: "Started a trial" },
  { key: "customers", label: "Subscribed" },
] as const

const DIMENSIONS = [
  { key: "pages", label: "Top pages" },
  { key: "sources", label: "Traffic sources" },
  { key: "devices", label: "Devices" },
  { key: "countries", label: "Countries" },
] as const

function dimensionLabel(label: string, language: Language) {
  if (language === "en" || !Object.hasOwn(analyticsDimensionStrings, label)) return label
  return analyticsDimensionStrings[label as keyof typeof analyticsDimensionStrings][language === "es" ? 0 : 1]
}

function analyticsData(state: State, period: Period) {
  const lookback = range(period)
  const previous = range(period, 1)
  const days = state.analytics.traffic.filter((row) => inRange(row.date, lookback))
  const before = state.analytics.traffic.filter((row) => inRange(row.date, previous))
  const totals = (rows: typeof days) => ({
    visitors: sum(rows, (row) => row.visitors),
    views: sum(rows, (row) => row.views),
    signups: sum(rows, (row) => row.signups),
    activated: sum(rows, (row) => row.activated),
    trials: sum(rows, (row) => row.trials),
    customers: sum(rows, (row) => row.customers),
  })
  const breakdown = summarizeTraffic(days)

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date))
  const step = period === 90 ? 7 : period === 30 ? 3 : 1
  const buckets = Array.from({ length: Math.ceil(sorted.length / step) }, (_, i) => {
    const rows = sorted.slice(i * step, (i + 1) * step)
    return { date: rows[0].date, ...totals(rows) }
  })
  return {
    days: sorted,
    totals: totals(days),
    before: totals(before),
    buckets,
    dimensions: DIMENSIONS.map(({ key, label }) => ({ key, label, rows: breakdown[key === "pages" ? "topPages" : key] })),
    cohorts: [...state.analytics.cohorts].sort((a, b) => b.month.localeCompare(a.month)).slice(0, 8),
  }
}

export function analyticsReport(state: State, period: Period): ReportRow[] {
  const data = analyticsData(state, period)
  return [
    ["Acquisition metrics", "Activation rate", "", (share(data.totals.activated, data.totals.signups) * 100).toFixed(2), "%"],
    ...data.days.flatMap((day): ReportRow[] => {
      const date = day.date.slice(0, 10)
      return [["Traffic", "Page views", date, day.views, "views"], ...FUNNEL.map(({ key, label }): ReportRow => ["Traffic", label, date, day[key], "people"])]
    }),
    ...FUNNEL.map(({ key, label }): ReportRow => ["Signup funnel", label, "", data.totals[key], "people"]),
    ...data.dimensions.flatMap(({ rows, label, key }) => rows.map((item): ReportRow => [label, label, item.label, item.value, key === "pages" ? "views" : "visits"])),
    ...data.cohorts.flatMap((cohort): ReportRow[] => [
      ["Retention cohorts", "Accounts", cohort.month.slice(0, 7), cohort.size, "accounts"],
      ...cohort.weeks.map((rate, i): ReportRow => ["Retention cohorts", `Week ${i}`, cohort.month.slice(0, 7), rate, "%"]),
    ]),
  ]
}

export function AnalyticsDashboard({ period }: { period: Period }) {
  const t = useT()
  const { state } = useStore()
  const format = useDashboardFormat()
  const data = analyticsData(state, period)
  const { totals, before } = data
  const labels = data.buckets.map((row) => format.day(row.date))
  const guide = t("vs previous period")
  const activation = share(totals.activated, totals.signups)
  const stats = [
    { label: t("Visitors"), value: totals.visitors, format: format.number, delta: change(totals.visitors, before.visitors), icon: MousePointer2, series: { labels, data: data.buckets.map((row) => row.visitors) } },
    { label: t("Page views"), value: totals.views, format: format.number, delta: change(totals.views, before.views), icon: Eye, series: { labels, data: data.buckets.map((row) => row.views) } },
    { label: t("Signups"), value: totals.signups, format: format.number, delta: change(totals.signups, before.signups), icon: UserRoundPlus, series: { labels, data: data.buckets.map((row) => row.signups) } },
    { label: t("Activation rate"), value: activation, format: format.percent, delta: change(activation, share(before.activated, before.signups)), icon: Activity, series: { labels, data: data.buckets.map((row) => share(row.activated, row.signups)) } },
  ]

  return (
    <section aria-label={t("Analytics")} className={dashboardStack}>
      <Metrics label={t("Acquisition metrics")} items={stats.map((item) => ({ ...item, comparison: guide }))} />
      <div className={dashboardGrid}>
        <Panel title={t("Traffic")} description={t("Visits and page views across the reporting period")} className="lg:col-span-2">
          <SeriesChart
            title={t("Traffic")}
            type="area"
            data={data.buckets.map((row, index) => ({ period: labels[index], visitors: row.visitors, views: row.views }))}
            config={{
              views: { label: t("Page views"), color: "var(--chart-2)" },
              visitors: { label: t("Visitors"), color: "var(--chart-1)" },
            }}
            formatValue={format.number}
          />
        </Panel>
        <Panel title={t("Signup funnel")} description={t("Conversion from first visit to paid plan")}>
          <ol className="flex flex-col gap-4">
            {FUNNEL.map(({ key, label }, i) => {
              const value = totals[key]
              return (
                <li key={key}>
                  <Meter value={value} max={Math.max(1, totals.visitors, value)} aria-label={t(label)} locale={format.locale} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
                    <MeterLabel className="text-[13px] font-medium"><span aria-hidden className="me-2 text-muted-foreground">{format.number(i + 1)}</span>{t(label)}</MeterLabel>
                    <span className="flex items-baseline gap-2 text-[12px] tabular-nums">
                      <bdi className="text-muted-foreground">{format.number(value)}</bdi>
                      <bdi>{format.percent(share(value, totals.visitors))}</bdi>
                    </span>
                    <MeterTrack className="col-span-2"><MeterIndicator className="bg-[var(--chart-1)]" /></MeterTrack>
                  </Meter>
                </li>
              )
            })}
          </ol>
        </Panel>
      </div>
      <Retention rows={data.cohorts} />
      <div className="grid gap-[var(--fd-gap)] lg:grid-cols-2">
        {data.dimensions.map(({ key, label, rows }) => {
          const items = rows.map((row) => ({ ...row, label: dimensionLabel(row.label, t.language) }))
          return (
            <Panel key={key} title={t(label)} description={t(key === "pages" ? "Page views in this period" : "Visits in this period")}>
              {key === "devices" ? <MixChart title={t(label)} items={items} /> : <RankedList items={items} total={sum(items, (row) => row.value)} />}
            </Panel>
          )
        })}
      </div>
    </section>
  )
}

function Retention({ rows }: { rows: ReturnType<typeof analyticsData>["cohorts"] }) {
  const t = useT()
  const format = useDashboardFormat()
  const weeks = Math.max(0, ...rows.map((row) => row.weeks.length))
  return (
    <Panel title={t("Retention cohorts")} description={t("Weekly return rate by signup month")}>
      {rows.length === 0 ? <NoRecords>{t("No cohorts recorded yet.")}</NoRecords> : (
        <div role="region" aria-label={t("Retention cohorts")} tabIndex={0} className="max-w-full overflow-x-auto rounded-[8px] focus-visible:outline-2 focus-visible:outline-ring [&>[data-slot=table-container]]:w-max [&>[data-slot=table-container]]:min-w-full">
          <Table aria-label={t("Retention cohorts")} className="w-full min-w-[32rem] [--table-height:2.5rem] [--table-padding:0.4rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">{t("Signup month")}</TableHead>
                <TableHead className="text-end">{t("Accounts")}</TableHead>
                {Array.from({ length: weeks }, (_, i) => <TableHead key={i} className="text-center">{t("Week")} {format.number(i)}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((cohort) => (
                <TableRow key={cohort.month}>
                  <TableCell render={<th scope="row" />} className="text-start font-medium">{format.month(cohort.month)}</TableCell>
                  <TableCell className="text-end text-muted-foreground">{format.number(cohort.size)}</TableCell>
                  {Array.from({ length: weeks }, (_, i) => {
                    const rate = cohort.weeks[i]
                    return <TableCell key={i} className="text-center">
                      {rate == null ? <span className="text-muted-foreground">—</span> : (
                        <span className="block rounded-[6px] px-2 py-1" style={{ background: `color-mix(in oklab, var(--chart-1) ${Math.min(32, 8 + rate * .24)}%, transparent)` }}>
                          {format.percent(rate / 100)}
                        </span>
                      )}
                    </TableCell>
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Panel>
  )
}
