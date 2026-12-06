import { time } from "../format"
import type { Language } from "../i18n"

export const glyph = { size: 14, strokeWidth: 1.75, "aria-hidden": true } as const
export const panel = "rounded-[14px] border border-border bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-4"
export const clock = (minutes: number, language: Language) => time(Date.UTC(2026, 11, 8, 0, minutes), language)
