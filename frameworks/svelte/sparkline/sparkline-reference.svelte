<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, referenceClass } from "./parts"

  export type SparklineReferenceProps = PartProps<ComponentProps<typeof parts.Reference>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineReferenceProps = $props()

</script>

<parts.Reference {...rest} class={cn(referenceClass, className)} />
