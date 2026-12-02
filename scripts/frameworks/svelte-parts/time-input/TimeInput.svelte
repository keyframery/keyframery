<script module lang="ts">
  import { TimeInput as SdkInput } from "@ui-sdk/svelte/time-input"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type TimeInputProps = PartProps<ComponentProps<typeof SdkInput>> & SpeedProps
</script>

<script lang="ts">
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import Segment from "./time-input-segment.svelte"

  let { speed, class: className, style, children: content, value = $bindable(), ...rest }: TimeInputProps = $props()
  useSpeed(() => speed)
</script>

<SdkInput {...rest} bind:value class={cn(@@CLASS(TimeInput,0), className)} style={withSpeedStyle(style, speedValue(speed))}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#each state.segments as segment (segment.key)}
        <Segment {segment} />
      {/each}
    {/if}
  {/snippet}
</SdkInput>
