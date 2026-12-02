<script module lang="ts">
  import { WaterfallAxis as SdkAxis, WaterfallTick as SdkTick } from "@ui-sdk/svelte/waterfall"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type WaterfallAxisProps = PartProps<ComponentProps<typeof SdkAxis>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: WaterfallAxisProps = $props()
</script>

<SdkAxis {...rest} class={cn("relative h-full flex-1", className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#each state.ticks as tick (tick.time)}
        <!-- The React Axis uses the animated primitive tick in its default content. -->
        <SdkTick time={tick.time} class="absolute start-(--waterfall-tick) transition-[inset-inline-start] duration-[calc(560ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none!" />
      {/each}
    {/if}
  {/snippet}
</SdkAxis>
