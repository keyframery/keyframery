<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartLegendItemProps = PartProps<ComponentProps<typeof parts.LegendItem>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts, legendItemMotion } from "./parts"

  let { class: className, children: content, ...rest }: ChartLegendItemProps = $props()
</script>

<parts.LegendItem {...rest} class={cn(legendItemMotion, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}<span data-indicator=""></span>{state.label}{/if}
  {/snippet}
</parts.LegendItem>
