<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { SkeletonRoot, skeletonLook, skeletonMotion } from "./parts"

  type OwnProps = { shimmer?: boolean; speed?: Speed }

  export type SkeletonProps = Omit<PartProps<ComponentProps<typeof SkeletonRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One placeholder block, hidden from assistive technology, with a sweeping light while `shimmer` is on. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, shimmer, speed, ...rest }: SkeletonProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<SkeletonRoot {...rest} {shimmer} style={withSpeedStyle(style, readSpeed())} class={cn(skeletonMotion, skeletonLook, className)} children={content} />

<style>
  :global {
    /* kf-skeleton: the keyframes this part animates with (React's <style href="kf-skeleton">), shipped with the component. */
    @keyframes kf-shimmer{0%{translate:-100% 0}62%,100%{translate:100% 0}}
  }
</style>
