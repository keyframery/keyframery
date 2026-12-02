<script module lang="ts">
  import type { SVGAttributes } from "svelte/elements"
  export type ChartSliceProps = SVGAttributes<SVGElement> & { value: string }
</script>

<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive"
  import { chart } from "$lib/components/keyframery/core/chart-core"
  import { cn } from "$lib/utils"
  import { sliceMotion } from "./parts"

  let { value, class: className, children: _children, ...rest }: ChartSliceProps = $props()
  const part = usePart(chart, "slice", () => ({ value }))
</script>

{#if part.present}
  <circle {...part.slot({ ...rest, class: cn(sliceMotion, className) })} />
{/if}
