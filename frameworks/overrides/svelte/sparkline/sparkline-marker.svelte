<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, markerClass } from "./parts"

  export type SparklineMarkerProps = PartProps<ComponentProps<typeof parts.Marker>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineMarkerProps = $props()

</script>

<parts.Marker {...rest} class={cn(markerClass, className)} />
