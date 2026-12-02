<script module lang="ts">
  import { MeterValue as SdkMeterValue } from "@ui-sdk/svelte/meter"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type MeterValueProps = PartProps<ComponentProps<typeof SdkMeterValue>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import Roll from "./roll.svelte"

  let { class: className, children: content, ...rest }: MeterValueProps = $props()
  const classes = @@CLASS(MeterValue)
</script>

<SdkMeterValue {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <Roll text={state.text} />
    {/if}
  {/snippet}
</SdkMeterValue>
