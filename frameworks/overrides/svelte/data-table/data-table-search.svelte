<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, useDataTable } from "./parts"
  import type { DataTableSearchLabels } from "./types"

  type OwnProps = { placeholder?: string; class?: string; labels?: DataTableSearchLabels
  }

  export type DataTableSearchProps = Omit<PartProps<ComponentProps<typeof parts.Search>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The search field, with a clear button while it holds text. */
  import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "$lib/components/keyframery/input-group"
  import { cn } from "$lib/utils"
  import Icon from "./icon.svelte"
  let { placeholder = "Search…", labels, class: className, ...rest }: DataTableSearchProps = $props()
  const api = useDataTable()
  const setSearch = (value: string, details?: { event?: Event }) => api.setSearch(value, details?.event)
</script>

<parts.Search {...rest} class={cn('w-[15rem] @max-[40rem]/data-table:w-full', className)}>
  {#snippet children(state)}
    <InputGroup class="h-[var(--data-table-control,2rem)] min-h-0 [--input-group-height:var(--data-table-control,2rem)]">
      <InputGroupAddon>
        <Icon name="Search" />
      </InputGroupAddon>
      <InputGroupInput data-data-table-search="" aria-label={labels?.search ?? state.label} placeholder={placeholder ?? 'Search…'} value={state.value} disabled={state.disabled} onValueChange={setSearch} />
      {#if state.value}
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label={labels?.clear ?? "Clear search"} onclick={(event: MouseEvent) => api.clearSearch(event)}>
            <Icon name="X" />
          </InputGroupButton>
        </InputGroupAddon>
      {/if}
    </InputGroup>
  {/snippet}
</parts.Search>
