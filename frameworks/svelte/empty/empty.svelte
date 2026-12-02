<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, MotionSpeed } from "$lib/keyframery"
  import { parts } from "./parts"

  type OwnProps = { speed?: Speed; announce?: boolean }

  export type EmptyProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Animated empty state on UI SDK's core (src/components/primitives/empty.tsx) with the Keyframery look (src/components/ui/empty.tsx).
     Cascade: the media pops and its icon's strokes draw; then the title, the description and each action rise
     out of a light blur. Plays every time the empty state appears. The cascade scales with --kf-flourish;
     at 0 only the whole state's short fade remains. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, speed, announce, ...rest }: EmptyProps = $props()

  const base = "transition-opacity duration-[calc(240ms*var(--kf-speed,1))] ease-house data-starting-style:opacity-0 motion-reduce:transition-none flex min-w-0 flex-1 flex-col items-center justify-center gap-[var(--empty-gap,1.25rem)] rounded-[16px] p-[var(--empty-padding,2rem)] text-center text-balance"
</script>

<MotionSpeed {speed}>
  <parts.Root {announce} {...rest} class={cn(base, className)} children={content} />
</MotionSpeed>

<style>
  :global {
    @keyframes kf-empty-rise { from { opacity: 0; translate: 0 10px; filter: blur(6px) } }
    @keyframes kf-empty-pop { from { opacity: 0; scale: 0.6; filter: blur(4px) } }
    @keyframes kf-empty-draw { from { stroke-dasharray: 80; stroke-dashoffset: 80 } to { stroke-dasharray: 80; stroke-dashoffset: 0 } }
    @media (prefers-reduced-motion: reduce) {
      @keyframes kf-empty-rise { from { opacity: 0 } }
      @keyframes kf-empty-pop { from { opacity: 0 } }
      @keyframes kf-empty-draw { from { opacity: 1 } }
    }
  }
</style>
