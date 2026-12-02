<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, extremeClass } from "./parts"

  export type SparklineExtremeProps = PartProps<ComponentProps<typeof parts.Extreme>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineExtremeProps = $props()

</script>

<parts.Extreme {...rest} class={cn(extremeClass, className)} />
