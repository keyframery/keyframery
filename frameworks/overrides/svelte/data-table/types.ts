import type { Component, Snippet } from "svelte"
import type { DataTableColumn } from "$lib/components/keyframery/core/data-table-core"

export type DataTableColumnDef<Row = never> = DataTableColumn<Row, Snippet<[Row, unknown]>, Component> & { class?: string }
