<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartPointsProps = PartProps<ComponentProps<typeof parts.Points>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import ChartPoint from "./chart-point.svelte"
  let { class: className, children: content, ...rest }: ChartPointsProps = $props()
</script>

<parts.Points {...rest} class={cn("absolute inset-0 outline-none", className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      {#each state.categories as category (category)}<ChartPoint value={category} />{/each}
    {/if}
  {/snippet}
</parts.Points>
