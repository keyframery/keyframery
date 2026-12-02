<script lang="ts" module>
  import { SegmentedControl as SegmentedControlPart } from "@ui-sdk/svelte/segmented-control"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type SegmentedControlProps<T extends string = string> = PartProps<ComponentProps<typeof SegmentedControlPart<T>>> & SpeedProps
</script>

<script lang="ts" generics="T extends string = string">
  /* @@BANNER */
  import { useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { mirrorLabels } from "$lib/label-copies"
  import { cn } from "$lib/utils"
  import SegmentedControlIndicator from "./segmented-control-indicator.svelte"

  let { class: className, children: content, orientation, speed, style, value = $bindable(), ...rest }: SegmentedControlProps<T> = $props()
  const motionSpeed = useSpeed(() => speed)
  const root = @@CLASS(SegmentedControl,0,orig)
  const clip = @@CLASS(SegmentedControl,2,orig)
  const row = @@CLASS(SegmentedControl,3,orig)
  const labels = mirrorLabels("segmented-control", "segmented-control-item", @@CONST(ui/segmented-control, itemBox), "segmented-control-item-copy")
</script>

<SegmentedControlPart
  {...rest}
  {orientation}
  bind:value
  class={cn(root, className)}
  style={withSpeedStyle(style, motionSpeed())}
>
  {#snippet children(state)}
    {@render content?.(state)}
    <SegmentedControlIndicator>
      <span class={clip}>
        <span data-orientation={orientation ?? "horizontal"} class={row} inert {@attach labels}></span>
      </span>
    </SegmentedControlIndicator>
  {/snippet}
</SegmentedControlPart>
