<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { rowClass, TableRowPart } from "./parts"

  type OwnProps = { selected?: boolean }

  export type TableRowProps = Omit<PartProps<ComponentProps<typeof TableRowPart>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Hover and selection fade. `selected` sets `aria-selected` and `data-selected` for the styles. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, selected, ...rest }: TableRowProps = $props()
</script>

<TableRowPart {...rest} {selected} class={cn(rowClass, className)} children={content} />
