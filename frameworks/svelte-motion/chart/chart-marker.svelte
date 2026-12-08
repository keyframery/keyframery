<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartMarkerProps = PartProps<ComponentProps<typeof parts.Marker>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts, markerMotion } from "./parts"

  let { class: className, ...rest }: ChartMarkerProps = $props()
</script>

<parts.Marker {...rest} class={cn(markerMotion, className)} />
