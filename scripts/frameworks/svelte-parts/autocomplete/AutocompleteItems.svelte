<script module lang="ts">
  import type { ListData } from "@ui-sdk/svelte/autocomplete"

  export type AutocompleteItemsProps = { items?: ListData<string> }
</script>

<script lang="ts">
  /* @@BANNER */
  import AutocompleteGroup from "./autocomplete-group.svelte"
  import AutocompleteGroupLabel from "./autocomplete-group-label.svelte"
  import AutocompleteItem from "./autocomplete-item.svelte"
  import AutocompleteItems from "./autocomplete-items.svelte"
  import AutocompleteSeparator from "./autocomplete-separator.svelte"
  import AutocompleteItemText from "./autocomplete-item-text.svelte"

  let { items }: AutocompleteItemsProps = $props()
</script>

{#each items ?? [] as entry, index (
  typeof entry === "string" ? entry
    : "type" in entry
      ? entry.type === "separator" ? `separator-${index}` : `group-${entry.label ?? index}`
      : typeof entry.value === "string" ? entry.value : index
)}
  {#if typeof entry === "string"}
    <AutocompleteItem value={entry}>
      <AutocompleteItemText />
    </AutocompleteItem>
  {:else if "type" in entry && entry.type === "separator"}
    <AutocompleteSeparator />
  {:else if "type" in entry && entry.type === "group"}
    <AutocompleteGroup>
      {#if entry.label}<AutocompleteGroupLabel>{entry.label}</AutocompleteGroupLabel>{/if}
      <AutocompleteItems items={entry.items} />
    </AutocompleteGroup>
  {:else}
    <AutocompleteItem value={entry.value} label={entry.label} disabled={entry.disabled} keywords={entry.keywords}>
      <AutocompleteItemText />
    </AutocompleteItem>
  {/if}
{/each}
