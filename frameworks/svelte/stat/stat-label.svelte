<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { statParts, labelClass } from "./parts"

  export type StatLabelProps = PartProps<ComponentProps<typeof statParts.Label>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: StatLabelProps = $props()

</script>

<statParts.Label {...rest} class={cn(labelClass, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}{state.label}{/if}
  {/snippet}
</statParts.Label>
