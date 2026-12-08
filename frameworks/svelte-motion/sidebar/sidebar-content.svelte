<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { contentClass, parts } from "./parts"

  export type SidebarContentProps = PartProps<ComponentProps<typeof parts.Content>>
</script>

<script lang="ts">
  /* Holds the groups. The current page's key (its ::before) glides from item to item, across groups. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: SidebarContentProps = $props()
</script>

<parts.Content {...rest} class={cn(contentClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</parts.Content>
