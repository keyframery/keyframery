<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type ChartLegendProps = PartProps<ComponentProps<typeof parts.Legend>> & { side?: "top" | "bottom" }
</script>

<script lang="ts">
  /* Toggles in a row: a swatch and a label. A hidden series keeps an outline of its swatch. Prop: side (top | bottom). */
  import { cn } from "$lib/utils"
  import ChartLegendItem from "./chart-legend-item.svelte"
  let { side = "bottom", class: className, children: content, ...rest }: ChartLegendProps = $props()
  const base = cn(
    "justify-center gap-x-1 gap-y-1 pt-3 data-[side=top]:pt-0 data-[side=top]:pb-3",
    "[&>[data-slot=chart-legend-item]]:h-7 [&>[data-slot=chart-legend-item]]:cursor-pointer [&>[data-slot=chart-legend-item]]:gap-2 [&>[data-slot=chart-legend-item]]:rounded-[8px] [&>[data-slot=chart-legend-item]]:px-2 [&>[data-slot=chart-legend-item]]:text-[12px] [&>[data-slot=chart-legend-item]]:font-medium [&>[data-slot=chart-legend-item]]:leading-none [&>[data-slot=chart-legend-item]]:text-foreground [&>[data-slot=chart-legend-item]]:outline-none",
    "[&>[data-slot=chart-legend-item]]:hover:bg-foreground/[0.04] [&>[data-slot=chart-legend-item]]:focus-visible:ring-2 [&>[data-slot=chart-legend-item]]:focus-visible:ring-ring",
    "[&>[data-slot=chart-legend-item][data-hidden]]:text-muted-foreground",
    "[&_[data-indicator]]:size-2.5 [&_[data-indicator]]:rounded-[3px] [&_[data-indicator]]:bg-[var(--chart-color)]",
    "[&>[data-hidden]>[data-indicator]]:bg-transparent [&>[data-hidden]>[data-indicator]]:shadow-[inset_0_0_0_1.5px_var(--chart-color)]",
  )
</script>

<parts.Legend {...rest} class={cn("flex flex-wrap [grid-area:bottom] data-[side=top]:[grid-area:top]", base, className)} data-side={side}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      {#each state.items as item (item.value)}<ChartLegendItem value={item.value} />{/each}
    {/if}
  {/snippet}
</parts.Legend>
