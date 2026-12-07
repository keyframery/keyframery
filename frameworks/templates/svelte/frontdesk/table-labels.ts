import type { DataTableRowLabels, DataTableSearchLabels } from "$lib/components/keyframery/data-table"

import type { Language } from "./data"
import { fill } from "./format"
import type { Message } from "./i18n"

type Translate = (key: Message) => string

/** A row's name for its checkbox and menu: the record's own name, never its English summary of every column. */
export function recordLabel(row: unknown, fallback: string) {
  if (typeof row !== "object" || !row) return fallback
  const record = row as Record<string, unknown>
  return [record.name, record.title, record.subject, record.number, record.email]
    .find((value): value is string => typeof value === "string" && !!value.trim()) ?? fallback
}

/** The table's row words in the reader's language; undefined keeps the component's English. */
export function tableRowLabels(t: Translate, language: Language): DataTableRowLabels | undefined {
  if (language === "en") return undefined
  return {
    selectAll: t("Select every row on this page"),
    select: (row, label) => fill(t("Select {row}"), { row: recordLabel(row, label) }),
    actions: t("Actions"),
    actionsFor: (row, label) => fill(t("Actions for {row}"), { row: recordLabel(row, label) }),
    nothingMatches: (query) => fill(t("Nothing matches “{query}”."), { query }),
    noRowsMatch: t("No rows match these filters."),
    clearFilters: t("Clear filters"),
  }
}

/** The search field's words in the reader's language; undefined keeps the component's English. */
export function tableSearchLabels(t: Translate, language: Language): DataTableSearchLabels | undefined {
  return language === "en" ? undefined : { search: t("Search"), clear: t("Clear search") }
}
