/* The CRM's rules for deal amounts and close dates, shared by the store, the create-deal wizard and lead
   conversion. Pure TS (no React) so the store's checks and the forms' checks are the same code.
   Every date here is a UTC calendar day, `YYYY-MM-DD`, read and written with UTC getters only. */

import { iso, NOW, type Activity, type Iso, type Language } from "./data"

const DAY = 86_400_000

/** The real clock, with the demo's timestamp as a floor. */
export const crmNow = () => Math.max(Date.now(), NOW)
export const today = () => iso(crmNow()).slice(0, 10)

/** Most recent completed call or meeting for the supplied contact activities. */
export function lastContactAt(activities: readonly Activity[], now = crmNow()) {
  let latest: Iso | undefined
  let latestTime = -Infinity
  for (const activity of activities) {
    if (activity.type === "note" || !activity.completedAt) continue
    const time = Date.parse(activity.completedAt)
    if (time <= now && time > latestTime) {
      latestTime = time
      latest = activity.completedAt
    }
  }
  return latest
}

/** `day` moved by whole days. */
export const addDays = (day: string, days: number) => iso(Date.parse(`${day}T00:00:00.000Z`) + days * DAY).slice(0, 10)

/** Every expected close date is stored at the same time of day. */
export const closeDateAt = (day: string): Iso => `${day}T09:00:00.000Z`

/** True when an ISO timestamp falls on a day before today. */
export const isPastDay = (value: Iso) => value.slice(0, 10) < today()

/** The largest deal amount: $1,000,000,000. */
export const MAX_CENTS = 100_000_000_000

export const amountMessages = {
  invalid: "Enter a positive amount with up to two decimal places.",
  tooLarge: "Enter an amount up to $1,000,000,000.",
} as const

/** Whole cents from a typed USD amount ("1250", "1,250.50", "$1250", ".75"), or why it can't be used. */
export function parseUsd(text: string, language: Language = "en"): { cents: number; error?: undefined } | { cents?: undefined; error: keyof typeof amountMessages } {
  const ascii = asciiDigits(text).trim().replace(/^\$\s*/, "").replaceAll("٬", ",").replaceAll("٫", ".")
  const spanishNumber = /^(?:\d{1,3}(?:\.\d{3})+|\d+)?(?:,\d{0,2})?$/
  const value = language === "es" && spanishNumber.test(ascii) ? ascii.replaceAll(".", "").replace(",", ".") : ascii
  if (!/^(?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d{0,2})?$/.test(value) || !/\d/.test(value)) return { error: "invalid" }
  const [whole, fraction = ""] = value.replaceAll(",", "").split(".")
  const cents = Number(whole || "0") * 100 + Number(fraction.padEnd(2, "0"))
  if (!Number.isSafeInteger(cents) || cents > MAX_CENTS) return { error: "tooLarge" }
  return cents > 0 ? { cents } : { error: "invalid" }
}

const ARABIC_DIGITS = /[٠-٩۰-۹]/g

export const asciiDigits = (text: string) => text.replace(ARABIC_DIGITS, (digit) => String(digit.charCodeAt(0) & 0xf))

/** The UTC day a person typed, in ISO or the month/day order of the reader's language. */
export function typedDay(text: string, language: Language = "en"): string | null {
  const parts = asciiDigits(text).match(/\d+/g)
  if (!parts || parts.length !== 3) return null
  const [a, b, c] = parts.map(Number)
  const [year, month, day] = parts[0].length === 4 ? [a, b, c] : language === "en" ? [c, a, b] : [c, b, a]
  const at = new Date(Date.UTC(year, month - 1, day))
  if (at.getUTCFullYear() !== year || at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) return null
  return at.toISOString().slice(0, 10)
}
