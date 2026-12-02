<script module lang="ts">
  import type { SVGAttributes } from "svelte/elements"
  export type ChartAreaProps = SVGAttributes<SVGElement> & { value: string }
</script>

<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive"
  import { chart } from "$lib/components/keyframery/core/chart-core"
  import { cn } from "$lib/utils"
  import { areaMotion } from "./parts"

  let { value, class: className, children: _children, ...rest }: ChartAreaProps = $props()
  const part = usePart(chart, "area", () => ({ value }))
</script>

{#if part.present}
  <path {...part.slot({ ...rest, class: cn(areaMotion, className) })} />
{/if}
