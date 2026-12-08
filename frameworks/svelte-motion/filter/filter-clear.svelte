<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ComboboxItem } from "@ui-sdk/svelte/combobox"

  export type FilterClearProps = Omit<PartProps<ComponentProps<typeof ComboboxItem>>, "value">
</script>

<script lang="ts">
  /* The "Clear filter" row at the foot of the list, centred. Only there while something is chosen;
     choosing it clears the filter. */
  import { FILTER_CLEAR } from "$lib/components/keyframery/core/filter-core"
  import { cn } from "$lib/utils"
  import { comboboxRow, row, useFilterState } from "./primitive"
  let { class: className, children: content, ...rest }: FilterClearProps = $props()
  const state = useFilterState("FilterClear")
</script>

{#if state().value.length}
  <ComboboxItem value={FILTER_CLEAR} label="Clear filter" {...rest} class={cn(comboboxRow, row, 'justify-center font-medium', className)}>
    {#snippet children(state)}
      {#if content}
        {@render content(state)}
      {:else}
        Clear filter
      {/if}
    {/snippet}
  </ComboboxItem>
{/if}
