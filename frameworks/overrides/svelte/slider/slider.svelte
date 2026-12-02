<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { Slider as SdkSlider } from "@ui-sdk/svelte/slider"
  import { useSpeed, withSpeedStyle, type SpeedProps, type PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type SliderProps = PartProps<ComponentProps<typeof SdkSlider>> & SpeedProps

  const baseClass = "group/slider flex w-full flex-col gap-2 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-disabled:opacity-50"
</script>

<script lang="ts">
  let { speed, style, class: className, value = $bindable(), ...rest }: SliderProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<SdkSlider {...rest} bind:value class={cn(baseClass, className)} style={withSpeedStyle(style, readSpeed())} />
