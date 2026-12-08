<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartDotProps = PartProps<ComponentProps<typeof parts.Dot>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts, dotMotion } from "./parts"

  let { class: className, ...rest }: ChartDotProps = $props()
</script>

<parts.Dot {...rest} class={cn(dotMotion, className)} />
