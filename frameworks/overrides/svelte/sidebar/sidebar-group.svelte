<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SidebarGroupProps = PartProps<ComponentProps<typeof parts.Group>> & {
    collapsible?: boolean
    defaultOpen?: boolean
    open?: boolean
    onOpenChange?: ComponentProps<typeof Collapsible>["onOpenChange"]
  }
</script>

<script lang="ts">
  import { Collapsible } from "@ui-sdk/svelte/collapsible"
  import { setContext } from "svelte"
  import { cn } from "$lib/utils"
  import { groupClass, groupKey, parts } from "./parts"

  let { collapsible = false, defaultOpen = true, open = $bindable(), onOpenChange, class: className, ...rest }: SidebarGroupProps = $props()
  setContext(groupKey, () => collapsible)
</script>

{#snippet group()}<parts.Group {...rest} class={cn(groupClass, className)} />{/snippet}
{#if collapsible}
  <!-- A controlled group passes `open` alone: the collapsible warns when it gets both. -->
  <Collapsible defaultOpen={open === undefined ? defaultOpen : undefined} bind:open {onOpenChange}>{@render group()}</Collapsible>
{:else}
  {@render group()}
{/if}
