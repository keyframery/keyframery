<script module lang="ts">
  import { ProgressValue as SdkProgressValue } from "@ui-sdk/svelte/progress"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ProgressValueProps = PartProps<ComponentProps<typeof SdkProgressValue>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import Roll from "./roll.svelte"

  let { class: className, children: content, ...rest }: ProgressValueProps = $props()
  const classes = @@CLASS(ProgressValue)
</script>

<SdkProgressValue {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <Roll text={state.text} />
    {/if}
  {/snippet}
</SdkProgressValue>
