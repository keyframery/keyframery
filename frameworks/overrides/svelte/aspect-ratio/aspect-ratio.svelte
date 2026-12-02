<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, MotionSpeed } from "$lib/keyframery"
  import { parts } from "./parts"

  type OwnProps = { speed?: Speed; ratio?: number }

  export type AspectRatioProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Animated aspect ratio on UI SDK's core (src/components/primitives/aspect-ratio.tsx) with the Keyframery look (src/components/ui/aspect-ratio.tsx).
     A new ratio is reached on a spring: the frame reshapes instead of snapping. The frame is a soft well with a
     hairline drawn inside it, and it rounds and clips whatever it holds. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, speed, ratio, ...rest }: AspectRatioProps = $props()

  const base = "relative transition-[aspect-ratio] duration-[calc(620ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none w-full overflow-hidden rounded-[var(--aspect-ratio-radius,14px)] bg-[var(--aspect-ratio-face,var(--muted))] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.07)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]"
</script>

<MotionSpeed {speed}>
  <parts.Root {ratio} {...rest} class={cn(base, className)} children={content} />
</MotionSpeed>
