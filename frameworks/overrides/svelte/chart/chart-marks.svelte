<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type ChartMarksProps = PartProps<ComponentProps<typeof parts.Marks>>
</script>

<script lang="ts">
  /* Bars in the series colour, rounded at their open ends; 2px lines with round joins; dots ringed in the card colour. */
  import { cn } from "$lib/utils"
  import ChartBar from "./chart-bar.svelte"
  import ChartSvg from "./chart-svg.svelte"
  import ChartGradient from "./chart-gradient.svelte"
  import ChartSlice from "./chart-slice.svelte"
  import ChartArea from "./chart-area.svelte"
  import ChartLine from "./chart-line.svelte"
  import ChartDot from "./chart-dot.svelte"
  import ChartMarker from "./chart-marker.svelte"
  let { ontransitionend, class: className, children: content, ...rest }: ChartMarksProps = $props()
  let entered = $state(false)
  function onEntered(event: Parameters<NonNullable<ChartMarksProps["ontransitionend"]>>[0]) {
    if (!entered && (event.target as HTMLElement).dataset.slot === "chart-bar") entered = true
    ontransitionend?.(event)
  }
  const base = cn(
    "[&>[data-slot=chart-bar]]:bg-[var(--chart-color)]",
    "[&>[data-slot=chart-bar][data-end]]:rounded-t-[var(--chart-radius,max(0px,calc(var(--radius,0.625rem)-6px)))] [&>[data-slot=chart-bar][data-start]]:rounded-b-[var(--chart-radius,max(0px,calc(var(--radius,0.625rem)-6px)))]",
    "group-data-[orientation=horizontal]/chart:[&>[data-slot=chart-bar]]:rounded-none group-data-[orientation=horizontal]/chart:[&>[data-slot=chart-bar][data-end]]:rounded-r-[var(--chart-radius,max(0px,calc(var(--radius,0.625rem)-6px)))] group-data-[orientation=horizontal]/chart:[&>[data-slot=chart-bar][data-start]]:rounded-l-[var(--chart-radius,max(0px,calc(var(--radius,0.625rem)-6px)))]",
    "[&_[data-slot=chart-line]]:[stroke:var(--chart-color)] [&_[data-slot=chart-line]]:[stroke-width:var(--chart-stroke,2px)] [&_[data-slot=chart-line]]:[stroke-linecap:round] [&_[data-slot=chart-line]]:[stroke-linejoin:round]",
    "[&>[data-slot=chart-dot]]:rounded-full [&>[data-slot=chart-dot]]:bg-[var(--chart-color)] [&>[data-slot=chart-dot]]:shadow-[0_0_0_2px_var(--card)]",
    "[&>[data-slot=chart-marker]]:rounded-full [&>[data-slot=chart-marker]]:bg-[var(--chart-color)] [&>[data-slot=chart-marker]]:shadow-[0_0_0_2.5px_var(--card),0_1px_4px_rgb(0_0_0/0.22)] dark:[&>[data-slot=chart-marker]]:shadow-[0_0_0_2.5px_var(--card),0_1px_4px_rgb(0_0_0/0.6)]",
    "[&_[data-slot=chart-slice]]:[stroke:var(--chart-color)]",
  )
</script>

<parts.Marks {...rest} class={cn("group/marks pointer-events-none absolute inset-0", base, className)} data-entered={entered ? "" : undefined} ontransitionend={onEntered}>
  {#snippet children(state)}
    {#if content}{@render content(state)}
    {:else if state.barKeys.length}
      {#each state.barKeys as value (value)}<ChartBar {value} />{/each}
    {:else if state.sliceKeys.length}
      <ChartSvg>{#each state.sliceKeys as value (value)}<ChartSlice {value} />{/each}</ChartSvg>
    {:else}
      <ChartSvg>
        <defs>{#each state.series as series (series.key)}<ChartGradient value={series.key} />{/each}</defs>
        {#each state.series as series (series.key)}<ChartArea value={series.key} />{/each}
        {#each state.series as series (series.key)}<ChartLine value={series.key} />{/each}
      </ChartSvg>
      {#each state.series as series (series.key)}
        {#each state.categories as category (category)}<ChartDot value={series.key + "\u001f" + category} />{/each}
      {/each}
      {#each state.series as series (series.key)}<ChartMarker value={series.key} />{/each}
    {/if}
  {/snippet}
</parts.Marks>
