<script lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { ComponentProps, Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { dataTable, textOf, valueOf, type DataTableColumn } from "$lib/components/keyframery/core/data-table-core"
  import { Menu, MenuContent, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Skeleton } from "$lib/components/keyframery/skeleton"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { cn } from "$lib/utils"

  import DataTableColumnHeader from "./data-table-column-header.svelte"
  import DataTableEmpty from "./data-table-empty.svelte"
  import DataTableHead from "./data-table-head.svelte"
  import DataTableRow from "./data-table-row.svelte"
  import Icon from "./icon.svelte"
  import { columnClass, stickyCell } from "./layout"
  import { dataTableBodyMotion, dataTableCellMotion, useDataTable } from "./parts"
  import { useColumnPresence } from "./column-presence.svelte"
  import type { DataTableColumnDef, DataTableColumnLabels, DataTableRowLabels } from "./types"

  let { state, rowActions, emptyTitle = "No results", emptyDescription, columnLabels, rowLabels }: {
    state: StateOf<typeof dataTable, "content">
    rowActions?: Snippet<[unknown]>
    emptyTitle?: string
    emptyDescription?: string
    columnLabels?: DataTableColumnLabels
    rowLabels?: DataTableRowLabels
  } = $props()

  const api = useDataTable()
  const presence = useColumnPresence(() => state.allColumns as DataTableColumnDef<unknown>[], () => state.columns as DataTableColumnDef<unknown>[])
  const columns = $derived(presence.columns())
  const span = $derived(columns.length + Number(state.selectable) + Number(Boolean(rowActions)))
  const edge = "first:ps-4 last:pe-4"
  const barWidths = ["72%", "54%", "64%", "46%", "68%", "58%"] as const
  const loadingRows = $derived(Array.from({ length: Math.min(state.pageSize, 12) }, (_, row) => row))

  function sortOf(column: DataTableColumnDef<unknown>) {
    return state.sort?.id === column.id ? state.sort.direction : "none"
  }

  function cellValue(column: DataTableColumnDef<unknown>, row: unknown) {
    return valueOf(column as DataTableColumn, row)
  }
</script>

<Table aria-label={state.label || undefined} {@attach presence.attach}>
  <TableHeader>
    <TableRow>
      {#if state.selectable}
        <TableHead class={cn("w-10 ps-4", stickyCell, "@max-[40rem]/data-table:left-0")}>
          <Checkbox aria-label={rowLabels?.selectAll ?? "Select every row on this page"} data-data-table-select-all=""
            disabled={state.loading || !state.entries.length}
            checked={state.pageSelection === "all" ? true : state.pageSelection === "some" ? "indeterminate" : false}
            onCheckedChange={(_checked, details) => api.togglePage(details?.event)} />
        </TableHead>
      {/if}
      {#each columns as { column, leaving } (column.id)}
        <DataTableHead value={column.id} data-leaving={leaving ? "" : undefined} data-sticky-edge={column.sticky ? "" : undefined}
          aria-hidden={leaving ? "true" : undefined} class={cn(dataTableCellMotion, edge, columnClass(column, state.selectable))}>
          {#snippet render({ props })}
            <TableHead {...(props as ComponentProps<typeof TableHead>)}>
              <div data-data-table-cell="" class={cn("-mx-1.5 flex items-center px-1.5", column.align === "end" && "justify-end", column.align === "center" && "justify-center")}>
                <DataTableColumnHeader id={column.id} label={column.header} sort={sortOf(column)}
                  sortable={column.sortable ?? true} hideable={column.hideable ?? true} align={column.align} labels={columnLabels} />
              </div>
            </TableHead>
          {/snippet}
        </DataTableHead>
      {/each}
      {#if rowActions}<TableHead class="w-12 pe-3"><span class="sr-only">{rowLabels?.actions ?? "Actions"}</span></TableHead>{/if}
    </TableRow>
  </TableHeader>

  <TableBody class={dataTableBodyMotion}>
    {#if state.loading}
      {#each loadingRows as r (r)}
        <TableRow class="hover:bg-transparent" aria-hidden="true">
          {#if state.selectable}<TableCell class="ps-4"><Skeleton class="size-4 rounded-[5px]" /></TableCell>{/if}
          {#each columns as { column }, c (column.id)}
            <TableCell class={cn(edge, columnClass(column, state.selectable))}>
              <Skeleton class={cn("h-3", column.align === "end" && "ms-auto")} style={`width:${barWidths[(r + c * 2) % barWidths.length]}`} />
            </TableCell>
          {/each}
          {#if rowActions}<TableCell />{/if}
        </TableRow>
      {/each}
    {:else if state.empty}
      <TableRow class="hover:bg-transparent">
        <TableCell colspan={span} class="h-auto p-0 whitespace-normal">
          <DataTableEmpty title={emptyTitle} description={emptyDescription} labels={rowLabels} />
        </TableCell>
      </TableRow>
    {:else}
      {#each state.entries as entry (`${state.epoch}:${entry.id}`)}
        <DataTableRow value={entry.id}>
          {#snippet render({ props })}
            <TableRow {...(props as ComponentProps<typeof TableRow>)}>
              {#if state.selectable}
                <TableCell class={cn("w-10 ps-4", stickyCell, "@max-[40rem]/data-table:left-0")}>
                  <Checkbox aria-label={rowLabels?.select?.(entry.row, api.rowLabel(entry.id)) ?? `Select ${api.rowLabel(entry.id)}`} data-data-table-select={entry.id}
                    checked={state.selected.includes(entry.id)}
                    onCheckedChange={(_checked, details) => api.toggleRow(entry.id, details?.event)} />
                </TableCell>
              {/if}
              {#each columns as { column, leaving } (column.id)}
                {@const value = cellValue(column, entry.row)}
                <TableCell data-leaving={leaving ? "" : undefined} data-sticky-edge={column.sticky ? "" : undefined}
                  aria-hidden={leaving ? "true" : undefined} class={cn(dataTableCellMotion, edge, columnClass(column, state.selectable))}>
                  <div data-data-table-cell="">{#if column.cell}{@render column.cell(entry.row, value)}{:else}{textOf(value)}{/if}</div>
                </TableCell>
              {/each}
              {#if rowActions}
                <TableCell class="w-12 pe-3 text-end">
                  <Menu>
                    <MenuTrigger data-data-table-row-menu={entry.id} aria-label={rowLabels?.actionsFor?.(entry.row, api.rowLabel(entry.id)) ?? `Actions for ${api.rowLabel(entry.id)}`}
                      class="ms-auto bg-none text-muted-foreground shadow-none dark:bg-none hover:text-foreground data-open:bg-accent data-open:text-foreground dark:shadow-none">
                      {#snippet render({ props })}
                        <Button variant="ghost" size="icon-sm" {...props}><Icon name="Ellipsis" /></Button>
                      {/snippet}
                    </MenuTrigger>
                    <MenuContent align="end" class="w-44">{@render rowActions(entry.row)}</MenuContent>
                  </Menu>
                </TableCell>
              {/if}
            </TableRow>
          {/snippet}
        </DataTableRow>
      {/each}
    {/if}
  </TableBody>
</Table>
