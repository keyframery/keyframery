<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  /** `pointsLabel` names the points' list for a screen reader, "Data points" by default. */
  export type ChartPlotProps = PartProps<ComponentProps<typeof parts.Plot>> & { pointsLabel?: string }
</script>

<script lang="ts">
  /* The plot. The points are the keyboard's targets: a ring shows on the one focused. */
  import { cn } from "$lib/utils"
  import ChartPoints from "./chart-points.svelte"
  import ChartGrid from "./chart-grid.svelte"
  import ChartCursor from "./chart-cursor.svelte"
  import ChartMarks from "./chart-marks.svelte"
  import ChartCenter from "./chart-center.svelte"
  import ChartTooltip from "./chart-tooltip.svelte"
  let { pointsLabel, class: className, children: content, ...rest }: ChartPlotProps = $props()
  const base = cn(
    "[&_[data-slot=chart-point]]:rounded-[10px] [&_[data-slot=chart-point]]:focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]",
    "group-data-[type=pie]/chart:[&_[data-slot=chart-point]]:rounded-full group-data-[type=donut]/chart:[&_[data-slot=chart-point]]:rounded-full",
    "group-data-[type=pie]/chart:[&_[data-slot=chart-point]]:focus-visible:shadow-[0_0_0_2px_var(--ring),0_0_0_4px_var(--background)]",
    "group-data-[type=donut]/chart:[&_[data-slot=chart-point]]:focus-visible:shadow-[0_0_0_2px_var(--ring),0_0_0_4px_var(--background)]",
  )
</script>

<parts.Plot {...rest} class={cn("relative min-h-0 min-w-0 [grid-area:plot] [container-type:size] touch-pan-y", base, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      <ChartGrid /><ChartCursor /><ChartMarks /><ChartCenter /><ChartTooltip />
    {/if}
    <ChartPoints {...pointsLabel ? { "aria-label": pointsLabel } : {}} />
  {/snippet}
</parts.Plot>
