<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, MotionSpeed } from "$lib/keyframery"
  import type { Dir } from "$lib/components/keyframery/core/direction-core"
  import { parts } from "./parts"

  type OwnProps = { dir?: Dir; defaultDir?: Dir; lang?: string; speed?: Speed }

  export type DirectionProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Animated reading direction on UI SDK's core (src/components/primitives/direction.tsx, src/components/ui/direction.tsx).
     An element with `dir` (and `lang`); everything inside reads the direction from the page. When the direction flips,
     the content inside comes in from the side it now reads from, out of a soft blur, one block after another. It never
     plays on first load, and scales with --kf-flourish. `onDirChange` fires when the direction changes. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, dir = $bindable(), defaultDir, lang, speed, ...rest }: DirectionProps = $props()

  const base = cn(
    "data-flipped:data-[dir=rtl]:[&>*]:animate-[kf-dir-rtl_calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_calc((min(sibling-index(),8)-1)*40ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards]",
    "data-flipped:data-[dir=ltr]:[&>*]:animate-[kf-dir-ltr_calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_calc((min(sibling-index(),8)-1)*40ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards]",
    "motion-reduce:[&>*]:animate-none!",
  )
</script>

<MotionSpeed {speed}>
  <parts.Root bind:dir {defaultDir} {lang} {...rest} class={cn(base, className)} children={content} />
</MotionSpeed>

<style>
  :global {
    /* Two names, so switching direction switches animation and restarts it. */
    @keyframes kf-dir-rtl { from { opacity: 0; translate: 28px 0; filter: blur(6px) } }
    @keyframes kf-dir-ltr { from { opacity: 0; translate: -28px 0; filter: blur(6px) } }
  }
</style>
