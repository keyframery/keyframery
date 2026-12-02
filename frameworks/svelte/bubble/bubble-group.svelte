<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, MotionSpeed } from "$lib/keyframery"
  import { groupParts as parts } from "./parts"

  type OwnProps = { speed?: Speed }

  export type BubbleGroupProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Bubbles from one sender: each arrives a beat after the one above it, and the corners between them tuck in. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, speed, ...rest }: BubbleGroupProps = $props()

  const base = "*:data-[slot=bubble]:[transition-delay:calc((min(sibling-index(),6)-1)*90ms*var(--kf-speed,1)*var(--kf-flourish,1))] flex min-w-0 flex-col gap-1 *:data-[align=start]:not-first:*:data-[slot=bubble-content]:rounded-ss-[4px] *:data-[align=start]:not-last:*:data-[slot=bubble-content]:rounded-es-[4px] *:data-[align=end]:not-first:*:data-[slot=bubble-content]:rounded-se-[4px] *:data-[align=end]:not-last:*:data-[slot=bubble-content]:rounded-ee-[4px]"
</script>

<MotionSpeed {speed}>
  <parts.Root {...rest} class={cn(base, className)} children={content} />
</MotionSpeed>
