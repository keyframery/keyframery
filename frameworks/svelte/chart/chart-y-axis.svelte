<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type ChartYAxisProps = PartProps<ComponentProps<typeof parts.YAxis>>
</script>

<script lang="ts">
  /* The axis up the left side: the values, or the categories for horizontal bars. */
  import { cn } from "$lib/utils"
  import ChartTick from "./chart-tick.svelte"
  let { class: className, children: content, ...rest }: ChartYAxisProps = $props()
  const base = cn(
    "pr-3 text-right",
    "[&>[data-slot=chart-tick]]:text-[11px] [&>[data-slot=chart-tick]]:leading-[1.3] [&>[data-slot=chart-tick]]:text-[color:var(--chart-axis,var(--muted-foreground))] [&>[data-slot=chart-tick]]:tabular-nums [&>[data-slot=chart-tick]]:justify-self-end",
  )
</script>

<parts.YAxis {...rest} class={cn("relative grid min-h-0 min-w-0 [grid-area:y]", base, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      {#each state.ticks as tick (tick.key)}<ChartTick value={tick.key} axis="y" />{/each}
    {/if}
  {/snippet}
</parts.YAxis>
