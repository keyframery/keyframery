<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, endClass } from "./parts"

  export type SparklineEndProps = PartProps<ComponentProps<typeof parts.End>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineEndProps = $props()

</script>

<parts.End {...rest} class={cn(endClass, className)} />
