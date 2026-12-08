<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, pointClass } from "./parts"

  export type SparklinePointProps = PartProps<ComponentProps<typeof parts.Point>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklinePointProps = $props()

</script>

<parts.Point {...rest} class={cn(pointClass, className)} />
