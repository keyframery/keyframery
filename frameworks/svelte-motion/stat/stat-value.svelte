<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { statParts, valueClass } from "./parts"

  export type StatValueProps = PartProps<ComponentProps<typeof statParts.Value>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import Roll from "./roll.svelte"

  let { class: className, children: content, ...rest }: StatValueProps = $props()

</script>

<statParts.Value {...rest} class={cn(valueClass, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}<Roll text={state.text} />{/if}
  {/snippet}
</statParts.Value>
