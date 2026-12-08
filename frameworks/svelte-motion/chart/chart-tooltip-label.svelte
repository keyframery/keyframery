<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartTooltipLabelProps = PartProps<ComponentProps<typeof parts.TooltipLabel>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, ...rest }: ChartTooltipLabelProps = $props()
</script>

<parts.TooltipLabel {...rest} class={cn(className)} />
