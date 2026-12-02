<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { insetClass, parts } from "./parts"

  export type SidebarInsetProps = PartProps<ComponentProps<typeof parts.Inset>>
</script>

<script lang="ts">
  /* The page beside the sidebar. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: SidebarInsetProps = $props()
</script>

<parts.Inset {...rest} class={cn(insetClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</parts.Inset>
