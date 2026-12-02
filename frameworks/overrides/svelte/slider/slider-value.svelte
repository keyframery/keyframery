<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { SliderValue as SdkValue } from "@ui-sdk/svelte/slider"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import SliderRoll from "./slider-roll.svelte"

  export type SliderValueProps = PartProps<ComponentProps<typeof SdkValue>>

  const baseClass = "text-[13px] leading-none font-medium tabular-nums"
</script>

<script lang="ts">
  let { class: className, children: content, ...rest }: SliderValueProps = $props()
</script>

<SdkValue {...rest} class={cn(baseClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <SliderRoll text={state.text} />
    {/if}
  {/snippet}
</SdkValue>
