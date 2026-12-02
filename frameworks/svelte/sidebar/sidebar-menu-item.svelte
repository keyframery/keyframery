<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type SidebarMenuItemProps = PartProps<ComponentProps<typeof parts.MenuItem>>
</script>

<script lang="ts">
  /* One row of a menu. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: SidebarMenuItemProps = $props()
</script>

<parts.MenuItem {...rest} class={cn(className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</parts.MenuItem>
