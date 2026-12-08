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

  /* React's span prop names also render as native Svelte table attributes. */
</script>

<TableCellPart
  {...rest}
  colspan={colSpan === undefined ? rest.colspan : Number(colSpan)}
  rowspan={rowSpan === undefined ? rest.rowspan : Number(rowSpan)}
  class={cn(cellClass, className)}
  children={content}
/>
