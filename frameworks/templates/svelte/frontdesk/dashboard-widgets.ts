/* What every dashboard shares: number formats in the workspace language, the stat row, panels, record links,
   series and mix charts, and the ranked list. */
import type { LucideIcon } from "@lucide/svelte"

import type { Language } from "./data"
import { useStore } from "./store.svelte"

export { default as Metrics } from "./dashboard-metrics.svelte"
export { default as Panel } from "./dashboard-panel.svelte"
export { default as RecordLink } from "./dashboard-record-link.svelte"
export { default as PanelLink } from "./dashboard-panel-link.svelte"
export { default as NoRecords } from "./dashboard-no-records.svelte"
export { default as SeriesChart } from "./dashboard-series-chart.svelte"
export { default as RankedList } from "./dashboard-ranked-list.svelte"
export { default as MixChart } from "./dashboard-mix-chart.svelte"

export const dashboardStack = "flex flex-col gap-[var(--fd-gap)]"
export const dashboardGrid = "grid gap-[var(--fd-gap)] lg:grid-cols-3"

const locales: Record<Language, string> = { en: "en-US", es: "es-ES", ar: "ar-u-nu-arab" }
export const share = (part: number, total: number) => total > 0 ? part / total : 0
export const change = (value: number, previous: number) => previous ? (value - previous) / Math.abs(previous) : null
export const sum = <T,>(items: readonly T[], valueOf: (item: T) => number) => items.reduce((total, item) => total + valueOf(item), 0)

/** The dashboard formats for a language. React's `useDashboardFormat()` reads the store's; here a component
    derives `dashboardFormat(store.state.appearance.language)`, or calls `useDashboardFormat()` for a getter. */
export function dashboardFormat(language: Language) {
  const locale = locales[language]
  const format = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options).format
  const currency = { style: "currency", currency: "USD" } as const
  const money = format({ ...currency, maximumFractionDigits: 0 })
  const centsMoney = format(currency)
  // Chronological chart axes use compact LTR numeric ticks even in an Arabic workspace.
  const compactFormat = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(
    language === "ar" ? "en-US" : locale,
    { ...options, notation: "compact", maximumFractionDigits: 1 },
  ).format
  const compactMoney = compactFormat(currency)
  const date = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options })
    return (value: string | number) => formatter.format(new Date(value))
  }
  return {
    number: format(),
    compact: compactFormat(),
    money: (cents: number) => money(cents / 100),
    exactMoney: (cents: number) => centsMoney(cents / 100),
    compactMoney: (cents: number) => compactMoney(cents / 100),
    percent: format({ style: "percent", maximumFractionDigits: 1 }),
    date: date({ day: "numeric", month: "short", year: "numeric" }),
    day: date({ day: "numeric", month: "short" }),
    today: date({ weekday: "long", month: "long", day: "numeric" }),
    time: date({ hour: "numeric", minute: "2-digit" }),
    month: date({ month: "short", year: "numeric" }),
  }
}

export type DashboardFormat = ReturnType<typeof dashboardFormat>

export function useDashboardFormat(): () => DashboardFormat {
  const store = useStore()
  return () => dashboardFormat(store.state.appearance.language)
}

export type Metric = {
  label: string
  value: number
  format: (n: number) => string
  icon: LucideIcon
  delta?: number | null
  comparison?: string
  downIsGood?: boolean
  series?: { data: number[]; labels: string[]; label?: string }
}

export type RankedItem = { label: string; value: number }

export type ReportRow = [section: string, metric: string, item: string, value: string | number, unit: string]
export const currencyUnits = (cents: number) => (cents / 100).toFixed(2)
