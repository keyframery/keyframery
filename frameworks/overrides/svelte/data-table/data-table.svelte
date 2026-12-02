<script module lang="ts">
  import type { Snippet } from "svelte"
  import type { SpeedProps } from "$lib/keyframery"
  import type { DataTableRootProps } from "./data-table-root.svelte"
  import type { DataTableColumnDef } from "./types"

  export type DataTableProps<Row = Record<string, unknown>> = Omit<DataTableRootProps<Row>, "columns"> & SpeedProps & {
    columns?: DataTableColumnDef<Row>[]
    searchPlaceholder?: string
    rowActions?: Snippet<[Row]>
    bulkActions?: Snippet<[string[]]>
    toolbar?: Snippet
    emptyTitle?: string
    emptyDescription?: string
  }
</script>

<script lang="ts" generics="Row = Record<string, unknown>">
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import DataTableBulkBar from "./data-table-bulk-bar.svelte"
  import DataTableContent from "./data-table-content.svelte"
  import DataTableFooter from "./data-table-footer.svelte"
  import DataTableRoot from "./data-table-root.svelte"
  import DataTableToolbar from "./data-table-toolbar.svelte"

  let { speed, searchPlaceholder, rowActions, bulkActions, toolbar, emptyTitle, emptyDescription,
    children: content, class: className, sort = $bindable(), search = $bindable(), filters = $bindable(),
    hiddenColumns = $bindable(), selected = $bindable(), page = $bindable(), pageSize = $bindable(), ...rest }: DataTableProps<Row> = $props()
</script>

<MotionSpeed {speed}>
  <DataTableRoot {...rest} bind:sort bind:search bind:filters bind:hiddenColumns bind:selected bind:page bind:pageSize class={cn("gap-3 text-[13px] text-foreground", className)}>
    {#snippet children(state)}
      {#if content}{@render content(state)}{:else}
        <DataTableToolbar {searchPlaceholder}>{@render toolbar?.()}</DataTableToolbar>
        <DataTableContent rowActions={rowActions as Snippet<[unknown]> | undefined} {emptyTitle} {emptyDescription} />
        <DataTableBulkBar actions={bulkActions} />
        <DataTableFooter />
      {/if}
    {/snippet}
  </DataTableRoot>
</MotionSpeed>
