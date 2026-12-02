<script lang="ts">
  import { TriggerMenuGroup, TriggerMenuGroupLabel, TriggerMenuItem, TriggerMenuItemIcon } from "$lib/components/keyframery/trigger-menu"
  import type { TriggerMenuData } from "@ui-sdk/svelte/trigger-menu"
  import type { PromptComposerItem } from "./types"

  let { items, lookup }: { items?: TriggerMenuData<unknown>; lookup: (value: string) => PromptComposerItem | undefined } = $props()
</script>

{#snippet rows(entries: TriggerMenuData<unknown>)}
  {#each entries as entry, i (i)}
    {#if entry && typeof entry === "object"}
      {#if "type" in entry && entry.type === "group"}
        <TriggerMenuGroup>
          {#if entry.label}<TriggerMenuGroupLabel>{entry.label}</TriggerMenuGroupLabel>{/if}
          {@render rows(entry.items)}
        </TriggerMenuGroup>
      {:else if "value" in entry && typeof entry.value === "string"}
        {@const details = lookup(entry.value)}
        {@const Icon = details?.icon}
        <TriggerMenuItem value={entry.value} label={entry.label} keywords={entry.keywords}>
          {#if Icon}<TriggerMenuItemIcon><Icon /></TriggerMenuItemIcon>{/if}
          <span class="min-w-0 flex-1 truncate">{entry.label}</span>
          {#if details?.description}<span class="shrink-0 text-[12px] text-muted-foreground tabular-nums group-data-highlighted/item:text-current/70">{details.description}</span>{/if}
        </TriggerMenuItem>
      {/if}
    {/if}
  {/each}
{/snippet}

{@render rows(items ?? [])}
