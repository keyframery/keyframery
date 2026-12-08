<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { statParts, deltaClass } from "./parts"

  export type StatDeltaProps = PartProps<ComponentProps<typeof statParts.Delta>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import Roll from "./roll.svelte"

  let { class: className, children: content, ...rest }: StatDeltaProps = $props()

</script>

<statParts.Delta {...rest} class={cn(deltaClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-up-right" aria-hidden="true">
        <path d="M7 7h10v10" />
        <path d="M7 17 17 7" />
      </svg>
      <span class="sr-only">{state.words}</span>
      <span aria-hidden="true"><Roll text={state.text} /></span>
    {/if}
  {/snippet}
</statParts.Delta>
