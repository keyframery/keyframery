<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartTooltipTotalProps = PartProps<ComponentProps<typeof parts.TooltipTotal>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, ...rest }: ChartTooltipTotalProps = $props()
</script>

<parts.TooltipTotal {...rest} class={cn(className)} />
