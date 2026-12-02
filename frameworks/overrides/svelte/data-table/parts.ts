import { createParts, type PrimitiveHandle } from "@ui-sdk/svelte/primitive"
import { getContext } from "svelte"

import { dataTable } from "$lib/components/keyframery/core/data-table-core"
import { cn } from "$lib/utils"

export const parts = createParts(dataTable, {
  root: "div",
  toolbar: "div",
  search: "div",
  filters: "div",
  reset: "div",
  view: "div",
  content: "div",
  empty: "div",
  footer: "div",
  "bulk-bar": "div",
})

/* ---------------------------------------------------------------- motion */

/** For the table body: the cascade, with the direction from the content part's `data-direction`. */
export const dataTableBodyMotion = cn(
  "[&>tr]:animate-[kf-data-table-row_calc(420ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards]",
  "[&>tr]:[animation-delay:calc(var(--kf-row,0)*30ms*var(--kf-speed,1)*var(--kf-flourish,1))]",
  "[[data-direction=backward]_&]:[--kf-dt-from:-8px]",
  "motion-reduce:[&>tr]:animate-none",
)

/** For every header and cell: a column that leaves folds to nothing; one that arrives opens out.
    Put the cell's content in an element with `data-data-table-cell` (the styled table does). */
export const dataTableCellMotion = cn(
  "transition-[padding] duration-[calc(320ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
  "data-leaving:px-0! data-leaving:duration-[calc(240ms*var(--kf-speed,1))]",
  "[&>[data-data-table-cell]]:[interpolate-size:allow-keywords] [&>[data-data-table-cell]]:w-auto [&>[data-data-table-cell]]:overflow-hidden",
  "[&>[data-data-table-cell]]:transition-[width,opacity,filter] [&>[data-data-table-cell]]:duration-[calc(360ms*var(--kf-speed,1))] [&>[data-data-table-cell]]:ease-house",
  "[&>[data-data-table-cell]]:starting:w-0 [&>[data-data-table-cell]]:starting:opacity-0 [&>[data-data-table-cell]]:starting:blur-[calc(4px*var(--kf-flourish,1))]",
  "data-leaving:[&>[data-data-table-cell]]:w-0 data-leaving:[&>[data-data-table-cell]]:opacity-0 data-leaving:[&>[data-data-table-cell]]:blur-[calc(4px*var(--kf-flourish,1))] data-leaving:[&>[data-data-table-cell]]:duration-[calc(240ms*var(--kf-speed,1))]",
  "motion-reduce:[&>[data-data-table-cell]]:transition-none",
)

/** Reset: slides in from the start while anything is filtered and takes no room otherwise. */
export const resetMotion = cn(
  "grid grid-cols-[0fr] opacity-0 -translate-x-2 blur-[calc(3px*var(--kf-flourish,1))] data-shown:grid-cols-[1fr] data-shown:translate-x-0 data-shown:opacity-100 data-shown:blur-none",
  "transition-[grid-template-columns,opacity,translate,filter] duration-[calc(200ms*var(--kf-speed,1))] ease-house",
  "data-shown:duration-[calc(380ms*var(--kf-speed,1))] data-shown:ease-spring",
  "[&>*]:min-w-0 [&>*]:overflow-hidden data-shown:[&>*]:overflow-visible",
  "motion-reduce:transition-none",
)

/** The bulk bar: a room of its own while rows are selected, the bar rising from the bottom centre. */
export const bulkBarMotion = cn(
  "pointer-events-none sticky bottom-4 z-20 flex justify-center",
  "-mt-3 h-0 data-open:mt-0 data-open:h-[var(--data-table-bar-room,2.5rem)]",
  "transition-[height,margin-top] duration-[calc(240ms*var(--kf-speed,1))] ease-house data-open:duration-[calc(380ms*var(--kf-speed,1))]",
  "[&>*]:pointer-events-auto [&>*]:absolute [&>*]:bottom-0 [&>*]:origin-bottom",
  "[&>*]:transition-[opacity,translate,scale,filter]",
  "data-open:[&>*]:animate-[kf-data-table-rise_calc(460ms*var(--kf-speed,1))_var(--ease-spring)_backwards]",
  "data-closed:[&>*]:pointer-events-none data-closed:[&>*]:translate-y-[calc(8px+4px*var(--kf-flourish,1))] data-closed:[&>*]:scale-[0.96] data-closed:[&>*]:opacity-0 data-closed:[&>*]:blur-[calc(4px*var(--kf-flourish,1))]",
  "data-closed:[&>*]:duration-[calc(160ms*var(--kf-speed,1))] data-closed:[&>*]:ease-house",
  "motion-reduce:transition-none motion-reduce:[&>*]:animate-none motion-reduce:[&>*]:transition-none",
)

/** The shared primitive API for controls composed inside the table. */
export function useDataTable() {
  const handle = getContext<PrimitiveHandle<typeof dataTable> | undefined>(dataTable)
  if (!handle) throw new Error("useDataTable must be used inside a DataTable")
  return handle.api
}
