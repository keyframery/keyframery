<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { SliderIndicator as SdkPart } from "@ui-sdk/svelte/slider"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type SliderIndicatorProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "[transition:left_calc(420ms*var(--kf-speed,1))_var(--ease-spring),right_calc(420ms*var(--kf-speed,1))_var(--ease-spring),width_calc(420ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(420ms*var(--kf-speed,1))_var(--ease-spring),height_calc(420ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(260ms*var(--kf-speed,1))_var(--ease-pop)] [[data-slot=slider][data-dragging]_&]:[transition:left_calc(200ms*var(--kf-speed,1))_var(--ease-spring),right_calc(200ms*var(--kf-speed,1))_var(--ease-spring),width_calc(200ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(200ms*var(--kf-speed,1))_var(--ease-spring),height_calc(200ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(260ms*var(--kf-speed,1))_var(--ease-pop)] motion-reduce:[transition:none]! rounded-[var(--slider-radius,9999px)] bg-[var(--slider-fill,var(--primary))] shadow-[inset_0_1px_0_rgb(255_255_255/0.14)]"
</script>

<script lang="ts">
  let { class: className, ...rest }: SliderIndicatorProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
