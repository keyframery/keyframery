<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps, SpeedProps } from "$lib/keyframery"

  import { variants } from "./classes"
  import { parts } from "./parts"

  export type BadgeProps = PartProps<ComponentProps<typeof parts.Root>> & SpeedProps & {
    variant?: keyof typeof variants
  }
</script>

<script lang="ts">
  import { useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  import BadgeDot from "./badge-dot.svelte"
  import { badgeLook, badgeMotion } from "./classes"
  import Roll from "./roll.svelte"

  let { variant = "default", speed, style, class: className, children: content, ...rest }: BadgeProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<parts.Root
  data-variant={variant}
  {...rest}
  class={cn(badgeMotion, badgeLook, variants[variant], className)}
  style={withSpeedStyle(style, readSpeed())}
>
  {#snippet children(state)}
    {#if state.dot}<BadgeDot />{/if}
    {#if state.count !== undefined}
      <Roll text={state.countText} />
      <span class="sr-only">{state.countText}</span>
    {/if}
    {@render content?.(state)}
  {/snippet}
</parts.Root>

<style>
  /* Switching between the two animation names restarts the pulse on a value change. */
  :global {
    @keyframes kf-badge-in{from{opacity:0;scale:.6}}
    @keyframes kf-badge-in-b{from{opacity:0;scale:.6}}
    @keyframes kf-badge-ping{from{opacity:.55;scale:1}to{opacity:0;scale:3.4}}
    @keyframes kf-badge-ping-b{from{opacity:.55;scale:1}to{opacity:0;scale:3.4}}
  }
</style>
