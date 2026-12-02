<script module lang="ts">
  import type { SVGAttributes } from "svelte/elements"
  export type ChartLineProps = SVGAttributes<SVGElement> & { value: string }
</script>

<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive"
  import { chart } from "$lib/components/keyframery/core/chart-core"
  import { cn } from "$lib/utils"
  import { lineMotion } from "./parts"

  let { value, class: className, children: _children, ...rest }: ChartLineProps = $props()
  const part = usePart(chart, "line", () => ({ value }))
</script>

{#if part.present}
  <path {...part.slot({ ...rest, class: cn(lineMotion, className) })} />
{/if}
