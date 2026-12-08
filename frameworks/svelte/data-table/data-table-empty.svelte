<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, useDataTable } from "./parts"

  type OwnProps = { title?: string; description?: string; class?: string
  }

  export type DataTableEmptyProps = Omit<PartProps<ComponentProps<typeof parts.Empty>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* "No results", with a button that clears the search and the filters. */
  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import Icon from "./icon.svelte"
  let { title = "No results", description, class: className, ...rest }: DataTableEmptyProps = $props()
  const api = useDataTable()
</script>

<parts.Empty {...rest} class={className}>
  {#snippet children(state)}
    <Empty class="py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon name="SearchX" class="size-5" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description ?? (state.search.trim() ? `Nothing matches “${state.search.trim()}”.` : "No rows match these filters.")}</EmptyDescription>
      </EmptyHeader>
      {#if state.filtered}
        <EmptyContent>
          <Button size="sm" data-data-table-clear="" onclick={(event: MouseEvent) => api.resetFilters(event)}>Clear filters</Button>
        </EmptyContent>
      {/if}
    </Empty>
  {/snippet}
</parts.Empty>
