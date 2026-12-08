<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, lineMotion } from "./parts"

  export type SparklineLineProps = PartProps<ComponentProps<typeof parts.Line>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineLineProps = $props()

</script>

<parts.Line {...rest} class={cn(lineMotion, className)} />
