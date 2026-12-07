<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, plotClass } from "./parts"

  /** `pointsLabel` names the points' list for a screen reader; the summary by default. */
  export type SparklinePlotProps = PartProps<ComponentProps<typeof parts.Plot>> & { pointsLabel?: string }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import SparklineReference from "./sparkline-reference.svelte"
  import SparklineCursor from "./sparkline-cursor.svelte"
  import SparklineBars from "./sparkline-bars.svelte"
  import SparklineSvg from "./sparkline-svg.svelte"
  import SparklineExtreme from "./sparkline-extreme.svelte"
  import SparklineMarker from "./sparkline-marker.svelte"
  import SparklineEnd from "./sparkline-end.svelte"
  import SparklineReadout from "./sparkline-readout.svelte"
  import SparklinePoints from "./sparkline-points.svelte"

  let { pointsLabel, class: className, children: content, ...rest }: SparklinePlotProps = $props()

</script>

<parts.Plot {...rest} class={cn(plotClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <SparklineReference />
      <SparklineCursor />
      {#if state.type === "bar"}<SparklineBars count={state.count} />{:else}<SparklineSvg />{/if}
      <SparklineExtreme value="max" />
      <SparklineExtreme value="min" />
      <SparklineMarker />
      <SparklineEnd />
      <SparklineReadout />
    {/if}
    <SparklinePoints {...pointsLabel ? { "aria-label": pointsLabel } : {}} />
  {/snippet}
</parts.Plot>
