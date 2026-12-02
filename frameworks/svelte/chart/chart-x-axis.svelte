<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type ChartXAxisProps = PartProps<ComponentProps<typeof parts.XAxis>>
</script>

<script lang="ts">
  /* The axis along the bottom: the categories, or the values for horizontal bars. */
  import { cn } from "$lib/utils"
  import ChartTick from "./chart-tick.svelte"
  let { class: className, children: content, ...rest }: ChartXAxisProps = $props()
  const base = cn(
    "pt-2.5",
    "[&>[data-slot=chart-tick]]:text-[11px] [&>[data-slot=chart-tick]]:leading-[1.3] [&>[data-slot=chart-tick]]:text-[color:var(--chart-axis,var(--muted-foreground))] [&>[data-slot=chart-tick]]:tabular-nums",
  )
</script>

<parts.XAxis {...rest} class={cn("relative grid min-h-0 min-w-0 [grid-area:x]", base, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      {#each state.ticks as tick (tick.key)}<ChartTick value={tick.key} axis="x" />{/each}
    {/if}
  {/snippet}
</parts.XAxis>
