<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { menuClass, parts } from "./parts"

  export type SidebarMenuProps = PartProps<ComponentProps<typeof parts.Menu>>
</script>

<script lang="ts">
  /* A list of pages. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: SidebarMenuProps = $props()
</script>

<parts.Menu {...rest} class={cn(menuClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</parts.Menu>
