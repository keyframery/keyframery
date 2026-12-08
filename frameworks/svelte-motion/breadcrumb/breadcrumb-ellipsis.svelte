<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type BreadcrumbEllipsisProps = PartProps<ComponentProps<typeof parts.Ellipsis>>
</script>

<script lang="ts">
  /* Stands for pages left out of a long trail. It's a picture: put it in a menu trigger with a name. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: BreadcrumbEllipsisProps = $props()

  const base = "flex size-6 items-center justify-center [&>svg]:size-4"
</script>

<parts.Ellipsis {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <circle cx="3.5" cy="8" r="1.15"></circle>
        <circle cx="8" cy="8" r="1.15"></circle>
        <circle cx="12.5" cy="8" r="1.15"></circle>
      </svg>
    {/if}
  {/snippet}
</parts.Ellipsis>
