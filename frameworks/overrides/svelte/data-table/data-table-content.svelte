<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"
  import type { DataTableColumnLabels, DataTableRowLabels } from "./types"

  type OwnProps = { rowActions?: Snippet<[unknown]>; emptyTitle?: string; emptyDescription?: string; class?: string; columnLabels?: DataTableColumnLabels; rowLabels?: DataTableRowLabels
  }

  export type DataTableContentProps = Omit<PartProps<ComponentProps<typeof parts.Content>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The table in its card: headers, rows (or the loading rows, or the empty state). Row menu items come from
     `rowActions` or the `#row-actions="{ row }"` slot. */
  import { cn } from "$lib/utils"
  import DataTableContentTable from "./data-table-content-table.svelte"
  let { rowActions, emptyTitle = "No results", emptyDescription, columnLabels, rowLabels, class: className, ...rest }: DataTableContentProps = $props()
  const base = cn(
    "overflow-hidden rounded-[var(--data-table-radius,14px)] bg-[var(--data-table-surface,var(--card))]",
    "shadow-[0_0_0_1px_var(--data-table-border,rgb(0_0_0/0.07)),0_1px_2px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_1px_var(--data-table-border,rgb(255_255_255/0.08))]",
    "[--table-height:var(--data-table-row-height,2.75rem)] [--table-accent:var(--data-table-accent,var(--foreground))]",
    /* On a narrow container the first columns stay put, so the scroll edge needs no fade. */
    "@max-[40rem]/data-table:[&_[data-slot=table-container]]:[mask-image:none]",
  )
</script>

<parts.Content {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    <DataTableContentTable {state} {rowActions} emptyTitle={emptyTitle ?? 'No results'} {emptyDescription} {columnLabels} {rowLabels} />
  {/snippet}
</parts.Content>
