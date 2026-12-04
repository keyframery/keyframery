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

<SdkInput {...rest} bind:value class={cn("relative isolate [anchor-scope:--kf-seg,--kf-seg-rest] before:pointer-events-none before:absolute before:-z-10 before:opacity-0 before:content-[''] before:[position-anchor:--kf-seg] before:top-[anchor(--kf-seg_top,anchor(--kf-seg-rest_top))] before:right-[anchor(--kf-seg_right,anchor(--kf-seg-rest_right))] before:bottom-[anchor(--kf-seg_bottom,anchor(--kf-seg-rest_bottom))] before:left-[anchor(--kf-seg_left,anchor(--kf-seg-rest_left))] before:[transition:top_calc(280ms*var(--kf-speed,1))_var(--ease-spring),right_calc(280ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(280ms*var(--kf-speed,1))_var(--ease-spring),left_calc(280ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(160ms*var(--kf-speed,1))_var(--ease-house)] has-[input:focus]:before:opacity-100 motion-reduce:before:[transition:none]! rounded-[var(--time-input-radius,10px)] bg-[var(--time-input-face,var(--background))] text-[13px] [--field-line:rgb(0_0_0/0.09)] dark:[--field-line:rgb(255_255_255/0.1)] shadow-[0_0_0_1px_var(--field-line),0_1px_2px_rgb(0_0_0/0.05)] dark:shadow-[0_0_0_1px_var(--field-line)] transition-[box-shadow,background-color] duration-[calc(150ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none! hover:[--field-line:rgb(0_0_0/0.16)] dark:hover:[--field-line:rgb(255_255_255/0.18)] inline-flex h-[var(--time-input-height,2.25rem)] w-fit [direction:ltr] min-w-0 cursor-text items-center px-2 text-[color:var(--time-input-ink,var(--foreground))] tabular-nums has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/25 has-[input:focus-visible]:[--field-line:var(--ring)] dark:has-[input:focus-visible]:[--field-line:var(--ring)] data-invalid:ring-destructive/25! data-invalid:[--field-line:var(--destructive)]! data-readonly:bg-[var(--time-input-face,color-mix(in_oklab,var(--muted)_50%,transparent))] before:rounded-[var(--time-input-segment-radius,6px)] before:bg-[var(--time-input-accent,var(--accent))] data-disabled:cursor-not-allowed data-disabled:bg-[var(--time-input-face,var(--muted))] data-disabled:text-[color:var(--time-input-ink,var(--muted-foreground))] data-disabled:[--field-line:rgb(0_0_0/0.06)] dark:data-disabled:[--field-line:rgb(255_255_255/0.06)]", className)} style={withSpeedStyle(style, speedValue(speed))}>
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
