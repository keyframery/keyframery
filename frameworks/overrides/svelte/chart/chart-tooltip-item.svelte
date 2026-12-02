<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartTooltipItemProps = PartProps<ComponentProps<typeof parts.TooltipItem>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, ...rest }: ChartTooltipItemProps = $props()
</script>

<parts.TooltipItem {...rest} class={cn(className)} />
