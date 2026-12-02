<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { SliderThumb as SdkPart } from "@ui-sdk/svelte/slider"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type SliderThumbProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "[transition:left_calc(420ms*var(--kf-speed,1))_var(--ease-spring),right_calc(420ms*var(--kf-speed,1))_var(--ease-spring),width_calc(420ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(420ms*var(--kf-speed,1))_var(--ease-spring),height_calc(420ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(260ms*var(--kf-speed,1))_var(--ease-pop)] [[data-slot=slider][data-dragging]_&]:[transition:left_calc(200ms*var(--kf-speed,1))_var(--ease-spring),right_calc(200ms*var(--kf-speed,1))_var(--ease-spring),width_calc(200ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(200ms*var(--kf-speed,1))_var(--ease-spring),height_calc(200ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(260ms*var(--kf-speed,1))_var(--ease-pop)] data-dragging:scale-[calc(1+0.3*var(--kf-flourish,1))] motion-reduce:[transition:none]! block size-[var(--slider-thumb-size,1rem)] rounded-[var(--slider-radius,9999px)] bg-[var(--slider-thumb,var(--background))] shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_1px_1px_rgb(0_0_0/0.06),0_2px_5px_-1px_rgb(0_0_0/0.16)] dark:bg-[var(--slider-thumb,color-mix(in_oklab,var(--foreground),var(--background)_8%))] dark:shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_1px_3px_rgb(0_0_0/0.5)] group-not-data-disabled/slider:hover:shadow-[0_0_0_1px_rgb(0_0_0/0.16),0_1px_1px_rgb(0_0_0/0.06),0_3px_7px_-1px_rgb(0_0_0/0.2)] group-not-data-disabled/slider:cursor-grab data-dragging:cursor-grabbing data-dragging:shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_2px_3px_rgb(0_0_0/0.08),0_6px_12px_-2px_rgb(0_0_0/0.22)] dark:data-dragging:shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_4px_10px_rgb(0_0_0/0.6)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background"
</script>

<script lang="ts">
  let { class: className, ...rest }: SliderThumbProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
