import { summarizeTraffic, type Language } from "./data"
import { analyticsDimensionStrings } from "./dashboard-strings"
import { type ReportRow, share, sum } from "./dashboard-widgets"
import { inRange, type Period, range, type State } from "./store"

/** A traffic source, device or country in the reader's language; pages and unknown labels stay as stored. */
export function dimensionLabel(label: string, language: Language) {
  if (language === "en" || !Object.hasOwn(analyticsDimensionStrings, label)) return label
  return analyticsDimensionStrings[label as keyof typeof analyticsDimensionStrings][language === "es" ? 0 : 1]
}

export const FUNNEL = [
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

export function analyticsData(state: State, period: Period) {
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
