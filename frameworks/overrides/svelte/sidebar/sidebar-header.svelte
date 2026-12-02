<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { headerClass, parts } from "./parts"

  export type SidebarHeaderProps = PartProps<ComponentProps<typeof parts.Header>>
</script>

<script lang="ts">
  /* The top of the sidebar: a trigger and a title. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: SidebarHeaderProps = $props()
</script>

<parts.Header {...rest} class={cn(headerClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</parts.Header>
