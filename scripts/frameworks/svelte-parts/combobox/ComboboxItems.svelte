<script module lang="ts">
  import type { ListData } from "@ui-sdk/svelte/combobox"

  export type ComboboxItemsProps = { items?: ListData<unknown> }
</script>

<script lang="ts">
  /* @@BANNER */
  import ComboboxGroup from "./combobox-group.svelte"
  import ComboboxGroupLabel from "./combobox-group-label.svelte"
  import ComboboxItem from "./combobox-item.svelte"
  import ComboboxItems from "./combobox-items.svelte"
  import ComboboxSeparator from "./combobox-separator.svelte"
  import ComboboxItemText from "./combobox-item-text.svelte"
  import ComboboxItemIndicator from "./combobox-item-indicator.svelte"

  let { items }: ComboboxItemsProps = $props()
</script>

{#each items ?? [] as entry, index (
  typeof entry === "string" ? entry
    : "type" in entry
      ? entry.type === "separator" ? `separator-${index}` : `group-${entry.label ?? index}`
      : typeof entry.value === "string" ? entry.value : index
)}
  {#if typeof entry === "string"}
    <ComboboxItem value={entry}>
      <ComboboxItemText>{entry}</ComboboxItemText>
      <ComboboxItemIndicator />
    </ComboboxItem>
  {:else if "type" in entry && entry.type === "separator"}
    <ComboboxSeparator />
  {:else if "type" in entry && entry.type === "group"}
    <ComboboxGroup>
      {#if entry.label}<ComboboxGroupLabel>{entry.label}</ComboboxGroupLabel>{/if}
      <ComboboxItems items={entry.items} />
    </ComboboxGroup>
  {:else}
    <ComboboxItem value={entry.value} label={entry.label} disabled={entry.disabled} keywords={entry.keywords}>
      <ComboboxItemText>{entry.label}</ComboboxItemText>
      <ComboboxItemIndicator />
    </ComboboxItem>
  {/if}
{/each}
