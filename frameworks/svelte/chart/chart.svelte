<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type ChartProps = PartProps<ComponentProps<typeof parts.Root>> & SpeedProps
</script>

<script lang="ts">
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { parts, rootLayout } from "./parts"
  import ChartLegend from "./chart-legend.svelte"
  import ChartPlot from "./chart-plot.svelte"
  import ChartTable from "./chart-table.svelte"
  import ChartXAxis from "./chart-x-axis.svelte"
  import ChartYAxis from "./chart-y-axis.svelte"

  let { speed, activeIndex = $bindable(), hiddenSeries = $bindable(), children: content, class: className, ...rest }: ChartProps = $props()
  const base = "h-[var(--chart-height,16rem)] w-full text-[12px] text-foreground"
</script>

<MotionSpeed {speed}>
  <parts.Root {...rest} bind:activeIndex bind:hiddenSeries class={cn(rootLayout, base, className)}>
    {#snippet children(state)}
      {#if content}
        {@render content(state)}
      {:else}
        {#if state.radial || state.series.length > 1}<ChartLegend />{/if}
        <ChartYAxis /><ChartPlot /><ChartXAxis />
      {/if}
      <ChartTable />
    {/snippet}
  </parts.Root>
</MotionSpeed>

<style>
  @keyframes -global-kf-chart-rise { from { opacity: 0; translate: 0 6px; filter: blur(3px) } }
</style>
