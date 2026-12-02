<script module lang="ts">
  import { Separator as SdkSeparator } from "@ui-sdk/svelte/separator"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type SeparatorProps = PartProps<ComponentProps<typeof SdkSeparator>> & SpeedProps
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, speed, style, ...rest }: SeparatorProps = $props()
  useSpeed(() => speed)
  const horizontalClasses = @@CLASS(Separator)
  const labeledRow = "[[data-slot=separator-label]+&]:flex-1"
  const verticalClasses = horizontalClasses.replace(labeledRow, `self-stretch ${labeledRow}`)
</script>

<SdkSeparator {...rest} style={withSpeedStyle(style, speedValue(speed))} class={cn(rest.orientation === "vertical" ? verticalClasses : horizontalClasses, className)} />
