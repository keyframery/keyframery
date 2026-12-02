<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { SliderTrack as SdkPart } from "@ui-sdk/svelte/slider"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type SliderTrackProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "h-[var(--slider-thickness,0.375rem)] w-full rounded-[var(--slider-radius,9999px)] bg-[var(--slider-track,var(--muted))] shadow-[inset_0_1px_1px_rgb(0_0_0/0.08),inset_0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-[var(--slider-track,var(--accent))] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.5),inset_0_0_0_1px_rgb(255_255_255/0.04)] data-[orientation=vertical]:h-full data-[orientation=vertical]:w-[var(--slider-thickness,0.375rem)]"
</script>

<script lang="ts">
  let { class: className, ...rest }: SliderTrackProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
