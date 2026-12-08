<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { SkeletonSwapContent, SkeletonSwapFallback, SkeletonSwapRoot, swapContent, swapFallback } from "./parts"

  type OwnProps = {
    loading: boolean
    /** Classes for the content layer, whose direct children cascade in. */
    contentClassName?: string
    fallback?: Snippet
  }

  export type SkeletonSwapProps = Omit<PartProps<ComponentProps<typeof SkeletonSwapRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Shows the `fallback` slot (your skeletons) while `loading`, then crossfades to the default slot.
     Content that mounts only once loaded gets the same entrance through @starting-style. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, loading, contentClassName, fallback, ...rest }: SkeletonSwapProps = $props()
</script>

<SkeletonSwapRoot {...rest} {loading} class={cn('grid', className)}>
  <SkeletonSwapFallback class={swapFallback}>
    {@render fallback?.()}
  </SkeletonSwapFallback>
  <SkeletonSwapContent class={cn(swapContent, contentClassName)} children={content} />
</SkeletonSwapRoot>
