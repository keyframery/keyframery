<script module lang="ts">
  import type { SVGAttributes } from "svelte/elements"
  export type ChartSvgProps = SVGAttributes<SVGElement>
</script>

<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive"
  import { chart } from "$lib/components/keyframery/core/chart-core"
  import { cn } from "$lib/utils"

  let { class: className, children, ...rest }: ChartSvgProps = $props()
  const part = usePart(chart, "svg")
</script>

{#if part.present}
  <svg {...part.slot({ ...rest, class: cn("absolute inset-0 size-full overflow-visible", className) })}>
    {@render children?.()}
  </svg>
{/if}
