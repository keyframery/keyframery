<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  type OwnProps = { searchPlaceholder?: string; class?: string
  }

  export type DataTableToolbarProps = Omit<PartProps<ComponentProps<typeof parts.Toolbar>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Search, the filter chips, Reset, then anything in the default slot and View. It wraps on a narrow container. */
  import { cn } from "$lib/utils"
  import DataTableFilters from "./data-table-filters.svelte"
  import DataTableReset from "./data-table-reset.svelte"
  import DataTableSearch from "./data-table-search.svelte"
  import DataTableView from "./data-table-view.svelte"

  let { children: content, searchPlaceholder, class: className, ...rest }: DataTableToolbarProps = $props()
</script>

<parts.Toolbar {...rest} class={cn('flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]', className)}>
  {#snippet children(state)}
    <DataTableSearch placeholder={searchPlaceholder} />
    <DataTableFilters />
    <DataTableReset />
    <div class="ms-auto flex items-center gap-2">
      {@render content?.(state)}
      <DataTableView />
    </div>
  {/snippet}
</parts.Toolbar>
