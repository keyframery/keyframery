<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type ChartGridProps = PartProps<ComponentProps<typeof parts.Grid>>
</script>

<script lang="ts">
  /* Hairline rules; the zero line a step stronger. */
  import { cn } from "$lib/utils"
  import ChartGridLine from "./chart-grid-line.svelte"
  let { class: className, children: content, ...rest }: ChartGridProps = $props()
  const base = cn(
    "[&>[data-slot=chart-grid-line]]:border-t [&>[data-slot=chart-grid-line]]:border-[color:color-mix(in_oklch,var(--chart-grid,var(--border))_75%,transparent)]",
    "[&>[data-slot=chart-grid-line][data-zero]]:border-[color:var(--chart-grid,var(--border))]",
    "group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:[&>[data-slot=chart-grid-line]]:border-t-0 group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:[&>[data-slot=chart-grid-line]]:border-l",
  )
</script>

<parts.Grid {...rest} class={cn("pointer-events-none absolute inset-0", base, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      {#each state.ticks as value (value)}<ChartGridLine {value} />{/each}
    {/if}
  {/snippet}
</parts.Grid>
