<script lang="ts" generics="Row = Record<string, unknown>">
  import { DataTable, type DataTableProps } from "$lib/components/keyframery/data-table"

  import TableBulkBar from "./table-bulk-bar.svelte"
  import TableContent from "./table-content.svelte"
  import TableFooter from "./table-footer.svelte"
  import TableToolbar from "./table-toolbar.svelte"

  let { children: content, searchPlaceholder, rowActions, bulkActions, toolbar, emptyTitle, emptyDescription, ...props }: DataTableProps<Row> = $props()
</script>

<DataTable {...props}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <TableToolbar {searchPlaceholder}>{@render toolbar?.()}</TableToolbar>
      <TableContent {rowActions} {emptyTitle} {emptyDescription} />
      <TableBulkBar actions={bulkActions} />
      <TableFooter />
    {/if}
  {/snippet}
</DataTable>
