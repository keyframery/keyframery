<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { footerClass, parts } from "./parts"

  export type SidebarFooterProps = PartProps<ComponentProps<typeof parts.Footer>>
</script>

<script lang="ts">
  /* The bottom of the sidebar. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: SidebarFooterProps = $props()
</script>

<parts.Footer {...rest} class={cn(footerClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</parts.Footer>
