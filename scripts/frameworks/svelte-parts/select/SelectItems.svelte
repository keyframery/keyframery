<script module lang="ts">
  import type { ListData } from "@ui-sdk/svelte/select"

  export type SelectItemsProps = { items?: ListData<unknown> }
</script>

<script lang="ts">
  /* @@BANNER */
  import SelectGroup from "./select-group.svelte"
  import SelectGroupLabel from "./select-group-label.svelte"
  import SelectItem from "./select-item.svelte"
  import SelectItemText from "./select-item-text.svelte"
  import SelectItemIndicator from "./select-item-indicator.svelte"
  import SelectItems from "./select-items.svelte"
  import SelectSeparator from "./select-separator.svelte"

  let { items }: SelectItemsProps = $props()
</script>

{#each items ?? [] as entry, index (
  typeof entry === "string" ? entry
    : "type" in entry
      ? entry.type === "separator" ? `separator-${index}` : `group-${entry.label ?? index}`
      : typeof entry.value === "string" ? entry.value : index
)}
  {#if typeof entry === "string"}
    <SelectItem value={entry}>
      <SelectItemText>{entry}</SelectItemText>
      <SelectItemIndicator />
    </SelectItem>
  {:else if "type" in entry && entry.type === "separator"}
    <SelectSeparator />
  {:else if "type" in entry && entry.type === "group"}
    <SelectGroup>
      {#if entry.label}<SelectGroupLabel>{entry.label}</SelectGroupLabel>{/if}
      <SelectItems items={entry.items} />
    </SelectGroup>
  {:else}
    <SelectItem value={entry.value} label={entry.label} disabled={entry.disabled}>
      <SelectItemText>{entry.label}</SelectItemText>
      <SelectItemIndicator />
    </SelectItem>
  {/if}
{/each}
