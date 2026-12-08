<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import type { SpinnerVariant } from "$lib/components/keyframery/core/spinner-core"
  import { SpinnerRoot, type SpinnerSize, spinnerLook, spinnerMotion, spinnerSizes } from "./parts"

  type OwnProps = {
    /** What a screen reader hears. Defaults to "Loading". */
    label?: string
    /** `"ring"` (the default) or `"spokes"`. */
    variant?: SpinnerVariant
    /** `"sm"` (14px), `"md"` (16px, the default) or `"lg"` (24px). */
    size?: SpinnerSize
    speed?: Speed
  }

  export type SpinnerProps = Omit<PartProps<ComponentProps<typeof SpinnerRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Animated spinner: `ring` (an arc that turns and stretches) or `spokes` (eight spokes fading round),
     in currentColor. It pops in when it appears and keeps turning while it is there. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, label, variant = "ring", size = "md", speed, ...rest }: SpinnerProps = $props()
  const readSpeed = useSpeed(() => speed)

  const spokes = Array.from({ length: 8 }, (_, i) => i)
</script>

<SpinnerRoot
  {...rest}
  {label}
  {variant}
  style={withSpeedStyle(style, readSpeed())}
  class={cn(spinnerMotion, spinnerSizes[size], spinnerLook, className)}
>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#if variant === 'spokes'}
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="size-full">
          {#each spokes as i (i)}
            <line
              x1="12"
              y1="3"
              x2="12"
              y2="7.5"
              stroke="currentColor"
              stroke-width="2.25"
              stroke-linecap="round"
              transform={`rotate(${i * 45} 12 12)`}
              style={`--kf-i: ${i}; opacity: ${1 - i * 0.1}`}
              class="animate-[kf-spinner-spoke_calc(800ms*var(--kf-speed,1))_linear_infinite] [animation-delay:calc((var(--kf-i)-8)*100ms*var(--kf-speed,1))] motion-reduce:animate-none"
            ></line>
          {/each}
        </svg>
      {:else}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          class="size-full animate-[kf-spinner-turn_calc(780ms*var(--kf-speed,1))_linear_infinite] motion-reduce:animate-none"
        >
          <circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="2.5" opacity="0.16"></circle>
          <circle
            cx="12"
            cy="12"
            r="9.5"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            pathLength="100"
            class="origin-center -rotate-90 [stroke-dasharray:72_100] animate-[kf-spinner-arc_calc(1500ms*var(--kf-speed,1))_var(--ease-house)_infinite] motion-reduce:animate-none"
          ></circle>
        </svg>
      {/if}
    {/if}
  {/snippet}
</SpinnerRoot>

<style>
  :global {
    /* kf-spinner: the keyframes this part animates with (React's <style href="kf-spinner">), shipped with the component. */
    @keyframes kf-spinner-in{from{opacity:0;scale:0.4;filter:blur(2px)}}@keyframes kf-spinner-turn{to{rotate:360deg}}@keyframes kf-spinner-arc{0%{stroke-dasharray:6 100;stroke-dashoffset:0}50%{stroke-dasharray:62 100;stroke-dashoffset:-14}100%{stroke-dasharray:6 100;stroke-dashoffset:-94}}@keyframes kf-spinner-spoke{from{opacity:1}to{opacity:0.16}}@media (prefers-reduced-motion:reduce){@keyframes kf-spinner-in{from{opacity:0}}}
  }
</style>
