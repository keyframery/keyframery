<script module lang="ts">
  import type { TreeItemData } from "@ui-sdk/svelte/tree"

  export type TreeItemsProps = { items: TreeItemData[] }
</script>

<script lang="ts">
  import { getContext } from "svelte"
  import TreeGroup from "./tree-group.svelte"
  import TreeItem from "./tree-item.svelte"
  import TreeItemCheckbox from "./tree-item-checkbox.svelte"
  import TreeItemIndicator from "./tree-item-indicator.svelte"
  import TreeItemLabel from "./tree-item-label.svelte"
  import TreeItems from "./tree-items.svelte"
  import { checkableKey } from "./context"

  let { items }: TreeItemsProps = $props()
  const checkable = getContext<(() => boolean | undefined) | undefined>(checkableKey)
</script>

{#each items as item (item.value)}
  {#snippet label()}
    {#if item.children}<TreeItemIndicator />{/if}
    {#if checkable?.()}<TreeItemCheckbox />{/if}
    <span class="truncate">{item.label}</span>
  {/snippet}
  <TreeItem value={item.value} branch={item.children !== undefined} disabled={item.disabled}>
    {#if item.href}
      <TreeItemLabel children={label}>
        {#snippet render({ props })}
          <a {...props} href={item.href}>{@render label()}</a>
        {/snippet}
      </TreeItemLabel>
    {:else}
      <TreeItemLabel children={label} />
    {/if}
    {#if item.children}
      <TreeGroup><TreeItems items={item.children} /></TreeGroup>
    {/if}
  </TreeItem>
{/each}
