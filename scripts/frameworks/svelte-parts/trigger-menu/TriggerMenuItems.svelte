<script module lang="ts">
  import type { TriggerMenuData } from "@ui-sdk/svelte/trigger-menu"

  export type TriggerMenuItemsProps = { items?: TriggerMenuData<unknown> }
</script>

<script lang="ts">
  /* @@BANNER */
  import TriggerMenuGroup from "./trigger-menu-group.svelte"
  import TriggerMenuGroupLabel from "./trigger-menu-group-label.svelte"
  import TriggerMenuItem from "./trigger-menu-item.svelte"
  import TriggerMenuItems from "./trigger-menu-items.svelte"
  import TriggerMenuSeparator from "./trigger-menu-separator.svelte"

  let { items }: TriggerMenuItemsProps = $props()
</script>

{#each items ?? [] as entry, index (
  typeof entry === "string" ? entry
    : "type" in entry
      ? entry.type === "separator" ? `separator-${index}` : `group-${entry.label ?? index}`
      : typeof entry.value === "string" ? entry.value : index
)}
  {#if typeof entry === "string"}
    <TriggerMenuItem value={entry} label={entry}>
      {entry}
    </TriggerMenuItem>
  {:else if "type" in entry && entry.type === "separator"}
    <TriggerMenuSeparator />
  {:else if "type" in entry && entry.type === "group"}
    <TriggerMenuGroup>
      {#if entry.label}<TriggerMenuGroupLabel>{entry.label}</TriggerMenuGroupLabel>{/if}
      <TriggerMenuItems items={entry.items} />
    </TriggerMenuGroup>
  {:else}
    <TriggerMenuItem value={entry.value} label={entry.label} disabled={entry.disabled} keywords={entry.keywords}>
      {entry.label}
    </TriggerMenuItem>
  {/if}
{/each}
