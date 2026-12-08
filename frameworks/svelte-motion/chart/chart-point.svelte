<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartPointProps = PartProps<ComponentProps<typeof parts.Point>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts, pointMotion } from "./parts"

  let { class: className, ...rest }: ChartPointProps = $props()
</script>

<parts.Point {...rest} class={cn(pointMotion, className)} />
