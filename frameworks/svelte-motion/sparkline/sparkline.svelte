<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type SparklineProps = PartProps<ComponentProps<typeof parts.Root>> & SpeedProps & { trendColor?: boolean }
</script>

<script lang="ts">
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { sparklineClass } from "./parts"
  import SparklinePlot from "./sparkline-plot.svelte"

  let { speed, trendColor = false, activeIndex = $bindable(), class: className, children: content, ...rest }: SparklineProps = $props()
</script>

<MotionSpeed {speed}>
  <parts.Root data-trend-color={trendColor ? "" : undefined} {...rest} bind:activeIndex class={cn(sparklineClass, className)}>
    {#snippet children(state)}
      {#if content}{@render content(state)}{:else}<SparklinePlot />{/if}
    {/snippet}
  </parts.Root>
</MotionSpeed>
