import { DAY, TODAY, iso, type Iso } from "./shared"

export type TrafficDay = {
  date: Iso
  visitors: number
  views: number
  signups: number
  activated: number
  trials: number
  customers: number
  sources: Record<string, number>
  devices: Record<string, number>
  countries: Record<string, number>
  pages: Record<string, number>
}
export type AnalyticsRow = { label: string; value: number }
export type RetentionCohort = { month: Iso; size: number; weeks: number[] }
export type Analytics = {
  traffic: TrafficDay[]
  cohorts: RetentionCohort[]
  funnel: AnalyticsRow[]
  topPages: AnalyticsRow[]
  sources: AnalyticsRow[]
  devices: AnalyticsRow[]
  countries: AnalyticsRow[]
}

/* Allocate whole events to the partitions without losing their sum to rounding. */
function split(total: number, weights: Record<string, number>) {
  const entries = Object.entries(weights)
  const sum = entries.reduce((n, [, value]) => n + value, 0)
  let used = 0
  return Object.fromEntries(entries.map(([label, weight], i) => {
    const value = i === entries.length - 1 ? total - used : Math.floor(total * weight / sum)
    used += value
    return [label, value]
  }))
}

export const traffic: TrafficDay[] = Array.from({ length: 180 }, (_, i) => {
  const timestamp = TODAY - (179 - i) * DAY
  const weekday = new Date(timestamp).getUTCDay()
  const weekdayWeight = [0.69, 1.04, 1.2, 1.13, 1.06, 0.91, 0.7][weekday]
  const momentum = Math.sin(i / 9) * 50 + (i * 73 % 130)
  const visitors = Math.round((420 + i * 3 + momentum) * weekdayWeight)
  const views = Math.round(visitors * (2.03 + (i % 13) * 0.03))
  const signups = Math.round(visitors * (0.042 + i % 7 * 0.002))
  const activated = Math.floor(signups * (0.51 + i % 11 * 0.014))
  const trials = Math.floor(activated * (0.53 + i % 5 * 0.04))
  const customers = Math.floor(trials * (0.18 + i % 3 * 0.012))
  return {
    date: iso(timestamp), visitors, views, signups, activated, trials, customers,
    sources: split(visitors, { Organic: 38 + i % 8, Direct: 25, Referral: 14, "Paid search": 10 + i % 4, Email: 7, Social: 5 }),
    devices: split(visitors, { Desktop: 59 + i % 6, Mobile: 32, Tablet: 6 }),
    countries: split(visitors, { "United States": 67 + i % 7, Canada: 13, "United Kingdom": 8, Australia: 4, Germany: 3, Other: 4 }),
    pages: split(views, { "/": 36, "/pricing": 18 + i % 4, "/product/scheduling": 13, "/help": 11, "/product/intake": 9, "/contact": 6, Other: 7 }),
  }
})

type Breakdown = "sources" | "devices" | "countries" | "pages"
export function summarizeTraffic(days: TrafficDay[]) {
  const group = (key: Breakdown) => {
    const totals = new Map<string, number>()
    for (const day of days) {
      for (const [label, value] of Object.entries(day[key])) totals.set(label, (totals.get(label) ?? 0) + value)
    }
    return Array.from(totals, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
  }
  const sum = (key: "visitors" | "signups" | "activated" | "trials" | "customers") => days.reduce((n, day) => n + day[key], 0)
  return {
    funnel: [
      { label: "Visited", value: sum("visitors") }, { label: "Signed up", value: sum("signups") },
      { label: "Activated", value: sum("activated") }, { label: "Trial", value: sum("trials") },
      { label: "Subscribed", value: sum("customers") },
    ],
    topPages: group("pages"), sources: group("sources"), devices: group("devices"), countries: group("countries"),
  }
}

export const cohorts: RetentionCohort[] = Array.from({ length: 6 }, (_, i) => {
  const month = iso(Date.UTC(2026, 6 + i, 1))
  const size = traffic.filter((day) => day.date.startsWith(month.slice(0, 7))).reduce((sum, day) => sum + day.signups, 0)
  const weeks = Array.from({ length: Math.min(8, 1 + Math.floor((TODAY - Date.parse(month)) / (7 * DAY))) }, (_, j) =>
    j === 0 ? 100 : Math.min(96, Math.round(79 - 17 * Math.log(j + 1) + i * 3 + ((j * 7 + i * 3) % 5))),
  )
  return { month, size, weeks }
})

export const analytics: Analytics = { traffic, cohorts, ...summarizeTraffic(traffic.slice(-30)) }
