<script lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { ComponentProps } from "svelte"
  import { dataTableBodyMotion, dataTableCellMotion, DataTableEmpty, DataTableHead, DataTableRow, useColumnPresence, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { columnClass } from "$lib/components/keyframery/data-table/layout"
  import { dataTable, textOf, valueOf } from "$lib/components/keyframery/core/data-table-core"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { cn } from "$lib/utils"

  import TableColumnHeader from "./tasks-table-column-header.svelte"

  let { state, emptyTitle, emptyDescription }: {
    state: StateOf<typeof dataTable, "content">
    emptyTitle: string
    emptyDescription: string
  } = $props()

  const presence = useColumnPresence(() => state.allColumns as DataTableColumnDef<unknown>[], () => state.columns as DataTableColumnDef<unknown>[])
  let columns = $derived(presence.columns())
  const edge = "first:ps-4 last:pe-4"
</script>

<Table aria-label={state.label || undefined} {@attach presence.attach}>
  <TableHeader>
    <TableRow>
      {#each columns as { column, leaving } (column.id)}
        <DataTableHead value={column.id} data-leaving={leaving ? "" : undefined} data-sticky-edge={column.sticky ? "" : undefined}
          aria-hidden={leaving ? "true" : undefined} class={cn(dataTableCellMotion, edge, columnClass(column, false))}>
          {#snippet render({ props })}
            <TableHead {...(props as ComponentProps<typeof TableHead>)}>
              <div data-data-table-cell="" class={cn("flex items-center", column.align === "end" && "justify-end", column.align === "center" && "justify-center")}>
                <TableColumnHeader id={column.id} label={column.header} sort={state.sort?.id === column.id ? state.sort.direction : "none"}
                  sortable={column.sortable ?? true} hideable={column.hideable ?? true} align={column.align} />
              </div>
            </TableHead>
          {/snippet}
        </DataTableHead>
      {/each}
    </TableRow>
  </TableHeader>
  <TableBody class={dataTableBodyMotion}>
    {#if state.empty}
      <TableRow class="hover:bg-transparent">
        <TableCell colspan={columns.length} class="h-auto p-0 whitespace-normal">
          <DataTableEmpty title={emptyTitle} description={emptyDescription} />
        </TableCell>
      </TableRow>
    {:else}
      {#each state.entries as entry (`${state.epoch}:${entry.id}`)}
        <DataTableRow value={entry.id}>
          {#snippet render({ props })}
            <TableRow {...(props as ComponentProps<typeof TableRow>)}>
              {#each columns as { column, leaving } (column.id)}
                {@const value = valueOf(column, entry.row)}
                <TableCell data-leaving={leaving ? "" : undefined} data-sticky-edge={column.sticky ? "" : undefined}
                  aria-hidden={leaving ? "true" : undefined} class={cn(dataTableCellMotion, edge, columnClass(column, false))}>
                  <div data-data-table-cell="">{#if column.cell}{@render column.cell(entry.row, value)}{:else}{textOf(value)}{/if}</div>
                </TableCell>
              {/each}
            </TableRow>
          {/snippet}
        </DataTableRow>
      {/each}
    {/if}
  </TableBody>
</Table>
