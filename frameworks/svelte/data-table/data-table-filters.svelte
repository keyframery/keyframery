<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, useDataTable } from "./parts"

  type OwnProps = { class?: string
  }

  export type DataTableFiltersProps = Omit<PartProps<ComponentProps<typeof parts.Filters>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A filter chip per filterable column, with the number of rows each value would leave. */
  import { Filter } from "$lib/components/keyframery/filter"
  import { cn } from "$lib/utils"
  let { class: className, ...rest }: DataTableFiltersProps = $props()
  const api = useDataTable()
  const setFilter = (id: string, value: string[], event?: Event) => api.setFilter(id, value, event)
</script>

<parts.Filters {...rest} class={cn('contents', className)}>
  {#snippet children(state)}
    {#each state.items as item (item.id)}
      <Filter data-filter={item.id} label={item.title} options={item.options.map((o) => ({ value: o.value, label: o.label, count: o.count, icon: o.icon as any }))} value={item.selected} onValueChange={(value, details) => setFilter(item.id, value, details.event)} />
    {/each}
  {/snippet}
</parts.Filters>
