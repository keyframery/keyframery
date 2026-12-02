<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type SidebarLabelProps = PartProps<ComponentProps<typeof parts.Label>>
</script>

<script lang="ts">
  /* Wrap the words of a menu button in this so they fold away on the rail. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: SidebarLabelProps = $props()
</script>

<parts.Label {...rest} class={cn(className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</parts.Label>
