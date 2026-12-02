<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { cellClass, TableCellPart } from "./parts"

  type OwnProps = { colSpan?: number | string; rowSpan?: number | string }

  export type TableCellProps = Omit<PartProps<ComponentProps<typeof TableCellPart>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, colSpan, rowSpan, ...rest }: TableCellProps = $props()

  /* React's `colSpan` / `rowSpan` names work too (`:col-span="3"`); they render as `colspan` / `rowspan`. */
</script>

<TableCellPart {...rest} class={cn(cellClass, className)} children={content} />
