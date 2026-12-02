<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartGridLineProps = PartProps<ComponentProps<typeof parts.GridLine>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts, gridLineMotion } from "./parts"

  let { class: className, ...rest }: ChartGridLineProps = $props()
</script>

<parts.GridLine {...rest} class={cn(gridLineMotion, className)} />
