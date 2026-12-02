<script module lang="ts">
  import type { CommandData } from "@ui-sdk/svelte/command"

  export type CommandItemsProps = { items: CommandData }
</script>

<script lang="ts">
  /* @@BANNER */
  import CommandGroup from "./command-group.svelte"
  import CommandGroupLabel from "./command-group-label.svelte"
  import CommandItem from "./command-item.svelte"
  import CommandItemText from "./command-item-text.svelte"
  import CommandItems from "./command-items.svelte"
  import CommandSeparator from "./command-separator.svelte"
  import CommandShortcut from "./command-shortcut.svelte"

  let { items }: CommandItemsProps = $props()
</script>

{#each items ?? [] as entry, index (
  typeof entry === "string" ? entry
    : "type" in entry
      ? entry.type === "separator" ? `separator-${index}` : `group-${entry.label ?? index}`
      : typeof entry.value === "string" ? entry.value : index
)}
  {#if typeof entry !== "string" && "type" in entry}
    {#if entry.type === "separator"}
      <CommandSeparator />
    {:else}
      <CommandGroup>
        {#if entry.label}<CommandGroupLabel>{entry.label}</CommandGroupLabel>{/if}
        <CommandItems items={entry.items} />
      </CommandGroup>
    {/if}
  {:else}
    {@const command = typeof entry === "string" ? { value: entry, label: entry } : entry}
    <CommandItem value={command.value} label={command.label} keywords={command.keywords} disabled={command.disabled} shortcut={command.shortcut}>
      <CommandItemText>{command.label}</CommandItemText>
      {#if command.shortcut}<CommandShortcut />{/if}
    </CommandItem>
  {/if}
{/each}
