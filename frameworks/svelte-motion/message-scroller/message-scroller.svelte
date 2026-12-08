<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type MessageScrollerProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, "scroller"> & SpeedProps & {
    controller?: ReturnType<typeof createScrollAreaController>
    stickToEnd?: boolean
  }
</script>

<script lang="ts">
  import { createScrollAreaController } from "@ui-sdk/svelte/scroll-area"
  import { ScrollArea, ScrollAreaScrollbar, ScrollAreaThumb } from "$lib/components/keyframery/scroll-area"
  import { useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { parts, rootClass } from "./parts"

  let { controller, stickToEnd = true, unread = $bindable(), speed, style, class: className, children: content, ...rest }: MessageScrollerProps = $props()
  const ownController = createScrollAreaController()
  const scroller = $derived(controller ?? ownController)
  const readSpeed = useSpeed(() => speed)
</script>

<parts.Root {...rest} bind:unread {scroller} style={withSpeedStyle(style, readSpeed())} class={cn(rootClass, className)}>
  {#snippet children(state)}
    <ScrollArea controller={scroller} {stickToEnd} class="min-h-0 flex-1 rounded-[inherit]">
      {@render content?.(state)}
      <ScrollAreaScrollbar><ScrollAreaThumb /></ScrollAreaScrollbar>
    </ScrollArea>
  {/snippet}
</parts.Root>
