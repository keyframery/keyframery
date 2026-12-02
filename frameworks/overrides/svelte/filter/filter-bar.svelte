<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { filterBarParts } from "./primitive"

  export type FilterBarProps = PartProps<ComponentProps<typeof filterBarParts.Root>>
</script>

<script lang="ts">
  /* The toolbar row of filters. Marks data-active while any filter inside has a value; wraps at phone
     width, and is the container the chips read their width from. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: FilterBarProps = $props()
</script>

<filterBarParts.Root aria-label="Filters" {...rest} class={cn('@container/filter-bar flex w-full flex-wrap items-center gap-2', className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</filterBarParts.Root>
