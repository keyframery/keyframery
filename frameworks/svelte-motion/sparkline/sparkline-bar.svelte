<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, barMotion } from "./parts"

  export type SparklineBarProps = PartProps<ComponentProps<typeof parts.Bar>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineBarProps = $props()

</script>

<parts.Bar {...rest} class={cn(barMotion, className)} />
