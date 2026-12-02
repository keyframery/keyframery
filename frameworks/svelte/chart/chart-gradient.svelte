<script module lang="ts">
  import type { SVGAttributes } from "svelte/elements"
  export type ChartGradientProps = SVGAttributes<SVGElement> & { value: string }
</script>

<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive"
  import { chart } from "$lib/components/keyframery/core/chart-core"


  let { value, class: className, children: _children, ...rest }: ChartGradientProps = $props()
  const part = usePart(chart, "gradient", () => ({ value }))
</script>

{#if part.present}
  <linearGradient {...part.slot({ ...rest, class: className })}>
    <stop offset="0" style="stop-color:var(--chart-color);stop-opacity:var(--chart-area-top,0.32)" />
      <stop offset="1" style="stop-color:var(--chart-color);stop-opacity:var(--chart-area-bottom,0.02)" />
  </linearGradient>
{/if}
