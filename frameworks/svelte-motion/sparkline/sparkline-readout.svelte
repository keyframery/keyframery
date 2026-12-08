<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, readoutClass } from "./parts"

  export type SparklineReadoutProps = PartProps<ComponentProps<typeof parts.Readout>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import Roll from "./roll.svelte"

  let { class: className, children: content, ...rest }: SparklineReadoutProps = $props()

</script>

<parts.Readout {...rest} class={cn(readoutClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#if state.label}<span data-readout-label="">{state.label}</span>{/if}
      <Roll text={state.text} />
    {/if}
  {/snippet}
</parts.Readout>
