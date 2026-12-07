/* The parts every dashboard view shares: number formats in the workspace language, the metrics row,
   panels, record links, charts and ranked lists. */
import { computed, type Component } from "vue"

import type { Language } from "./data"
import { localeForLanguage } from "./format"
import { useStore } from "./store"

export { default as Metrics } from "./dashboard/Metrics.vue"
export { default as MixChart } from "./dashboard/MixChart.vue"
export { default as NoRecords } from "./dashboard/NoRecords.vue"
export { default as Panel } from "./dashboard/Panel.vue"
export { default as PanelLink } from "./dashboard/PanelLink.vue"
export { default as RankedList } from "./dashboard/RankedList.vue"
export { default as RecordLink } from "./dashboard/RecordLink.vue"
export { default as SeriesChart } from "./dashboard/SeriesChart.vue"

export const dashboardStack = "flex flex-col gap-[var(--fd-gap)]"
export const dashboardGrid = "grid gap-[var(--fd-gap)] lg:grid-cols-3"

export const share = (part: number, total: number) => total > 0 ? part / total : 0
export const change = (value: number, previous: number) => previous ? (value - previous) / Math.abs(previous) : null
export const sum = <T,>(items: readonly T[], valueOf: (item: T) => number) => items.reduce((total, item) => total + valueOf(item), 0)

function dashboardFormat(language: Language) {
  const locale = localeForLanguage(language)
  const format = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options).format
  const currency = { style: "currency", currency: "USD" } as const
  const money = format({ ...currency, maximumFractionDigits: 0 })
  const centsMoney = format(currency)
  const compactFormat = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(
    locale,
    { ...options, notation: "compact", maximumFractionDigits: 1 },
  ).format
  const compactMoney = compactFormat(currency)
  const date = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { timeZone: "UTC", calendar: "gregory", ...options })
    return (value: string | number) => formatter.format(new Date(value))
  }
  return {
    locale,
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

/** The formats in the workspace language. Each call reads the language, so templates and computeds follow it. */
export function useDashboardFormat(): DashboardFormat {
  const { state } = useStore()
  const current = computed(() => dashboardFormat(state.appearance.language))
  const formats = Object.fromEntries((Object.keys(dashboardFormat("en")) as (keyof DashboardFormat)[])
    .filter((key) => key !== "locale")
    .map((key) => [key, (value: never) => (current.value[key] as (value: never) => string)(value)]))
  /* The locale is a getter, so a template that reads it follows the language too. */
  return Object.defineProperty(formats, "locale", { get: () => current.value.locale, enumerable: true }) as unknown as DashboardFormat
}

export type Metric = {
  label: string
  value: number
  format: (n: number) => string
  icon: Component
  delta?: number | null
  comparison?: string
  downIsGood?: boolean
  series?: { data: number[]; labels: string[]; label?: string; type?: "area" | "bar" }
}

export type RankedItem = { label: string; value: number }

export type ReportRow = [section: string, metric: string, item: string, value: string | number, unit: string]
export const currencyUnits = (cents: number) => (cents / 100).toFixed(2)
