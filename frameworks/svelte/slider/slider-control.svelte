<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { SliderControl as SdkPart } from "@ui-sdk/svelte/slider"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type SliderControlProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "relative flex h-5 w-full cursor-pointer touch-none items-center px-2 select-none data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-5 data-[orientation=vertical]:flex-col data-[orientation=vertical]:px-0 data-[orientation=vertical]:py-2 data-disabled:cursor-not-allowed"
</script>

<script lang="ts">
  let { class: className, ...rest }: SliderControlProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
