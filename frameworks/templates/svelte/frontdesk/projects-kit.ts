import { localeForLanguage } from "./format"
import type { Language } from "./i18n"

export const projectStatuses = { planning: "Planning", active: "Active", "on-hold": "On hold", complete: "Complete" } as const
export const projectPath = (id: string) => `/projects/${encodeURIComponent(id)}`

export const projectDate = (value: string, language: Language) =>
  new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value))
