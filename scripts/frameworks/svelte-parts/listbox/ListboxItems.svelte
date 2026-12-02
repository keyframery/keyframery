<script module lang="ts">
  import type { ListData } from "@ui-sdk/svelte/listbox"

  export type ListboxItemsProps = { items?: ListData<unknown> }

  function keyFor(entry: ListData<unknown>[number], index: number) {
    if (typeof entry === "string") return entry
    if ("type" in entry && entry.type === "separator") return `separator-${index}`
    if ("type" in entry && entry.type === "group") return `group-${entry.label ?? index}`
    return typeof entry.value === "string" ? entry.value : index
  }
</script>

<script lang="ts">
  import ListboxGroup from "./listbox-group.svelte"
  import ListboxGroupLabel from "./listbox-group-label.svelte"
  import ListboxItem from "./listbox-item.svelte"
  import ListboxItemIndicator from "./listbox-item-indicator.svelte"
  import ListboxItems from "./listbox-items.svelte"
  import ListboxSeparator from "./listbox-separator.svelte"

  let { items }: ListboxItemsProps = $props()
</script>

{#each items ?? [] as entry, index (keyFor(entry, index))}
  {#if typeof entry === "string"}
    <ListboxItem value={entry}>{entry}<ListboxItemIndicator /></ListboxItem>
  {:else if "type" in entry && entry.type === "separator"}
    <ListboxSeparator />
  {:else if "type" in entry && entry.type === "group"}
    <ListboxGroup>
      {#if entry.label}<ListboxGroupLabel>{entry.label}</ListboxGroupLabel>{/if}
      <ListboxItems items={entry.items} />
    </ListboxGroup>
  {:else}
    <ListboxItem value={entry.value} label={entry.label} disabled={entry.disabled}>
      {entry.label}<ListboxItemIndicator />
    </ListboxItem>
  {/if}
{/each}
