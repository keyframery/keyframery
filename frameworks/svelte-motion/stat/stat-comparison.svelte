<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { statParts, comparisonClass } from "./parts"

  export type StatComparisonProps = PartProps<ComponentProps<typeof statParts.Comparison>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: StatComparisonProps = $props()

</script>

<statParts.Comparison {...rest} class={cn(comparisonClass, className)} />
