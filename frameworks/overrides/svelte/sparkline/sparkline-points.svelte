<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, pointsClass } from "./parts"

  export type SparklinePointsProps = PartProps<ComponentProps<typeof parts.Points>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import SparklinePoint from "./sparkline-point.svelte"

  let { class: className, ...rest }: SparklinePointsProps = $props()

</script>

<parts.Points {...rest} class={cn(pointsClass, className)}>
  {#snippet children(state)}
    {#each state.keys as key (key)}
      <SparklinePoint value={key} />
    {/each}
  {/snippet}
</parts.Points>
