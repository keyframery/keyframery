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
