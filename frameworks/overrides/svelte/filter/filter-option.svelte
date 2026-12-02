<script module lang="ts">
  import type { ComponentProps, Component } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type FilterOptionProps = PartProps<ComponentProps<typeof ComboboxItem>> & { value: string; icon?: Component; count?: number }
</script>

<script lang="ts">
  import { getContext } from "svelte"
  import { ComboboxItem } from "@ui-sdk/svelte/combobox"
  import { cn } from "$lib/utils"
  import { Roll } from "$lib/components/keyframery/badge"
  import FilterOptionIndicator from "./filter-option-indicator.svelte"
  import { comboboxRow, filterRollKey, row } from "./primitive"
  const countVersion = getContext<(() => number) | undefined>(filterRollKey) ?? (() => 0)
  let { icon: Icon, count, children: content, value, label, class: className, ...rest }: FilterOptionProps = $props()
</script>

<ComboboxItem {value} {label} {...rest} class={cn(comboboxRow, row, className)}>
  {#snippet children(state)}
    <FilterOptionIndicator />
    {#if Icon}<span class="grid size-4 shrink-0 place-items-center text-muted-foreground [&_svg]:size-3.5"><Icon /></span>{/if}
    <span class="min-w-0 flex-1 truncate">{#if content}{@render content(state)}{:else}{label ?? value}{/if}</span>
    {#if count !== undefined}
      <span class="ml-auto pl-2 font-mono text-[12px] text-muted-foreground tabular-nums">{#key countVersion()}<Roll text={String(count)} />{/key}<span class="sr-only">{count}</span></span>
    {/if}
  {/snippet}
</ComboboxItem>
