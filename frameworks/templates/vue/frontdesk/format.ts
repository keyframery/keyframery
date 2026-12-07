/* Dates use UTC so the server and browser print the same thing. */

import { type Cents, type Iso, type Language, NOW } from "./data"
import type { Message } from "./i18n"

const locales = { en: "en-US", es: "es-ES", ar: "ar-u-nu-arab" } satisfies Record<Language, string>
export const localeForLanguage = (language: Language) => locales[language]

const currency = { style: "currency", currency: "USD" } as const

function makeFormats(language: Language) {
  const locale = locales[language]
  const number = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options).format
  const calendar = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(
    locale, { timeZone: "UTC", calendar: "gregory", ...options },
  ).format
  return {
    money: number(currency),
    moneyWhole: number({ ...currency, maximumFractionDigits: 0 }),
    moneyShort: number({ ...currency, notation: "compact", maximumFractionDigits: 1 }),
    count: number(),
    decimal: number({ maximumFractionDigits: 20 }),
    day: calendar({ day: "numeric", month: "short" }),
    date: calendar({ day: "numeric", month: "short", year: "numeric" }),
    time: calendar({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    weekday: calendar({ weekday: "short" }),
  }
}

const formats = { en: makeFormats("en"), es: makeFormats("es"), ar: makeFormats("ar") }

/** $1,284.50 */
export const money = (cents: Cents, language: Language = "en") => formats[language].money(cents / 100)
/** $1,285, for headline figures and axes. */
export const moneyWhole = (cents: Cents, language: Language = "en") => formats[language].moneyWhole(Math.round(cents / 100))
/** $1.3k, for chart ticks. */
export const moneyShort = (cents: Cents, language: Language = "en") => formats[language].moneyShort(cents / 100)
export const count = (n: number, language: Language = "en") => formats[language].count(Math.round(n))
export const decimal = (n: number, language: Language = "en") => formats[language].decimal(n)
/** 3.4% */
export const percent = (share: number, digits = 1) => `${(share * 100).toFixed(digits)}%`

const at = (value: Iso | number) => new Date(typeof value === "number" ? value : Date.parse(value))

/** 19 Nov */
export const day = (value: Iso | number, language: Language = "en") => formats[language].day(at(value))
/** 19 Nov 2026 */
export const date = (value: Iso | number, language: Language = "en") => formats[language].date(at(value))
/** 14:30 */
export const time = (value: Iso | number, language: Language = "en") => formats[language].time(at(value))
/** Thu */
export const weekday = (value: Iso | number, language: Language = "en") => formats[language].weekday(at(value))

/** "4 min ago", "3 h ago", "Yesterday", "16 Nov". Against the template's fixed today. */
export function ago(value: Iso | number, language: Language = "en") {
  const minutes = Math.round((NOW - at(value).getTime()) / 60_000)
  if (language !== "en") {
    const relative = new Intl.RelativeTimeFormat(locales[language], { numeric: "auto", style: "short" })
    if (minutes < 60) return relative.format(-Math.max(0, minutes), "minute")
    const hours = Math.round(minutes / 60)
    if (hours < 24) return relative.format(-hours, "hour")
    if (hours < 48) return relative.format(-1, "day")
    return day(value, language)
  }
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  if (hours < 48) return "Yesterday"
  return day(value)
}

/** "Today, 14:30", "Yesterday, 09:12", "16 Nov, 18:40" */
export function when(value: Iso | number, language: Language = "en") {
  const d = at(value)
  const today = new Date(NOW)
  const sameDay = (a: Date, b: Date) => a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth() && a.getUTCDate() === b.getUTCDate()
  const yesterday = new Date(NOW - 86_400_000)
  const offset = sameDay(d, today) ? 0 : sameDay(d, yesterday) ? -1 : null
  const prefix = offset === null ? day(value, language) : new Intl.RelativeTimeFormat(locales[language], { numeric: "auto" }).format(offset, "day")
  return `${prefix.charAt(0).toLocaleUpperCase(locales[language])}${prefix.slice(1)}, ${time(value, language)}`
}

export function initials(name: string) {
  const words = name.split(/\s+/).filter((word) => /^\p{L}/u.test(word))
  const capitals = words.filter((word) => /^\p{Lu}/u.test(word))
  return (capitals.length >= 2 ? capitals : words).slice(0, 2)
    .map((word) => Array.from(word)[0].toUpperCase())
    .join("")
}

export const plural = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`


export type Translate = ((key: Message) => string) & { language?: Language }

/** Puts named values into a translated sentence. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) => (Object.hasOwn(values, key) ? String(values[key]) : match))

/** Chooses the singular or plural key and formats its count in the reader's locale. */
export const counted = (t: Translate, n: number, one: Message, many: Message) =>
  fill(t(n === 1 ? one : many), { count: count(n, t.language) })
