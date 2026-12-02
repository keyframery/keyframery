<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { DataTableColumn } from "$lib/components/keyframery/core/data-table-core"

  export type DataTableRootProps<Row = Record<string, unknown>> = Omit<PartProps<ComponentProps<typeof parts.Root>>, "data" | "columns" | "getRowId"> & {
    data?: readonly Row[]
    columns?: DataTableColumn<Row, unknown, unknown>[]
    getRowId?: (row: Row, index: number) => string
  }
</script>

<script lang="ts" generics="Row = Record<string, unknown>">
  import { Part, usePart, type PrimitiveHandle } from "@ui-sdk/svelte/primitive"
  import { onDestroy, setContext, untrack } from "svelte"

  import { dataTable, type DataTableOptions } from "$lib/components/keyframery/core/data-table-core"
  import { cn } from "$lib/utils"
  import type { parts } from "./parts"

  let {
    class: className, data, columns, getRowId, label, loading, selectable, pageSizes,
    sort = $bindable(), defaultSort, onSortChange,
    search = $bindable(), defaultSearch, onSearchChange,
    filters = $bindable(), defaultFilters, onFiltersChange,
    hiddenColumns = $bindable(), defaultHiddenColumns, onHiddenColumnsChange,
    selected = $bindable(), defaultSelected, onSelectedChange,
    page = $bindable(), defaultPage, onPageChange,
    pageSize = $bindable(), defaultPageSize, onPageSizeChange,
    ...rest
  }: DataTableRootProps<Row> = $props()

  const id = $props.id()
  function options(): DataTableOptions & { id: string } {
    return {
      id: "ui-sdk-" + id, data: data as DataTableOptions["data"], columns: columns as unknown as DataTableOptions["columns"],
      getRowId: getRowId as DataTableOptions["getRowId"], label, loading, selectable, pageSizes,
      sort, defaultSort, search, defaultSearch, filters, defaultFilters, hiddenColumns, defaultHiddenColumns,
      selected, defaultSelected, page, defaultPage, pageSize, defaultPageSize,
      onSortChange(next, details) {
        onSortChange?.(next, details)
        if (!details.canceled) sort = next
      },
      onSearchChange(next, details) {
        onSearchChange?.(next, details)
        if (!details.canceled) search = next
      },
      onFiltersChange(next, details) {
        onFiltersChange?.(next, details)
        if (!details.canceled) filters = next
      },
      onHiddenColumnsChange(next, details) {
        onHiddenColumnsChange?.(next, details)
        if (!details.canceled) hiddenColumns = next
      },
      onSelectedChange(next, details) {
        onSelectedChange?.(next, details)
        if (!details.canceled) selected = next
      },
      onPageChange(next, details) {
        onPageChange?.(next, details)
        if (!details.canceled) page = next
      },
      onPageSizeChange(next, details) {
        onPageSizeChange?.(next, details)
        if (!details.canceled) pageSize = next
      },
    }
  }

  // The core copies controlled filters during sync. Commit a snapshot on prop changes so that
  // repeated store reads in the core's derived-model subscriber see the same filters object.
  let previous = untrack(options)
  const instance = dataTable(previous)
  const handle: PrimitiveHandle<typeof dataTable> = {
    instance,
    get api() { return instance.api },
    get state() { return instance.get() },
    controls(key) { return options()[key as keyof DataTableOptions] !== undefined },
  }
  setContext(dataTable, handle)
  const root = usePart(handle, "root")
  $effect.pre(() => {
    const next = options()
    if (next.data !== previous.data || next.columns !== previous.columns || next.getRowId !== previous.getRowId ||
      next.label !== previous.label || next.loading !== previous.loading || next.selectable !== previous.selectable ||
      next.pageSizes !== previous.pageSizes || next.sort !== previous.sort || next.search !== previous.search ||
      next.filters !== previous.filters || next.hiddenColumns !== previous.hiddenColumns || next.selected !== previous.selected ||
      next.page !== previous.page || next.pageSize !== previous.pageSize) {
      previous = next
      untrack(() => instance.setOptions(next))
    }
  })
  onDestroy(() => instance.destroy())
</script>

{#if root.present}
  <Part tag="div" part={root} props={{ ...rest, class: cn("@container/data-table relative flex min-w-0 flex-col", className) }} />
{/if}

<style>
  @keyframes -global-kf-data-table-row { from { opacity: 0; translate: 0 var(--kf-dt-from, 8px); filter: blur(3px) } }
  @keyframes -global-kf-data-table-rise { from { opacity: 0; translate: 0 calc(8px + 6px * var(--kf-flourish, 1)); scale: calc(.96 - .02 * var(--kf-flourish, 1)); filter: blur(calc(6px * var(--kf-flourish, 1))) } }
</style>
