<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartTickProps = PartProps<ComponentProps<typeof parts.Tick>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts, tickMotion } from "./parts"
  import Roll from "./roll.svelte"
  let { axis, class: className, children: content, ...rest }: ChartTickProps = $props()
</script>

<parts.Tick {...rest} class={cn(tickMotion, className)} {axis}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else if axis === "y" || /[0-9]/.test(state.label)}<Roll text={state.label} />{:else}{state.label}{/if}
  {/snippet}
</parts.Tick>
