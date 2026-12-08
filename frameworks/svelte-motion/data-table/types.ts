import type { Component, Snippet } from "svelte"
import type { DataTableColumn } from "$lib/components/keyframery/core/data-table-core"

export type DataTableColumnDef<Row = never> = DataTableColumn<Row, Snippet<[Row, unknown]>, Component> & { class?: string }

export type DataTableColumnLabels = {
  trigger?: (column: string, sort: "ascending" | "descending" | "none") => string
  ascending?: string
  descending?: string
  hide?: string
}

export type DataTableBulkLabels = {
  toolbar?: string
  clear?: string
  selected?: (count: number) => string
}

/** The rows' words, for a reader in another language. Each defaults to English; `label` is the row's own name. */
export type DataTableRowLabels = {
  selectAll?: string
  select?: (row: unknown, label: string) => string
  actions?: string
  actionsFor?: (row: unknown, label: string) => string
  nothingMatches?: (query: string) => string
  noRowsMatch?: string
  clearFilters?: string
}

/** The search field's words. `search` names the field; `clear` names its clear button. */
export type DataTableSearchLabels = { search?: string; clear?: string }
