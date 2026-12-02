<script module lang="ts">
  import { AutocompleteList as SdkAutocompleteList } from "@ui-sdk/svelte/autocomplete"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type AutocompleteListProps = PartProps<ComponentProps<typeof SdkAutocompleteList>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import AutocompleteItems from "./autocomplete-items.svelte"

  let { class: className, children: content, ...rest }: AutocompleteListProps = $props()
  const classes = @@CLASS(AutocompleteList)
</script>

<SdkAutocompleteList {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <AutocompleteItems items={state.items} />
    {/if}
  {/snippet}
</SdkAutocompleteList>
