<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { statParts, chartClass } from "./parts"

  export type StatChartProps = PartProps<ComponentProps<typeof statParts.Chart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: StatChartProps = $props()

</script>

<statParts.Chart {...rest} class={cn(chartClass, className)} />
