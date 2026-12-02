<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, areaMotion } from "./parts"

  export type SparklineAreaProps = PartProps<ComponentProps<typeof parts.Area>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineAreaProps = $props()

</script>

<parts.Area {...rest} class={cn(areaMotion, className)} />
