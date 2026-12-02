<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import { Meter as SdkMeter } from "@ui-sdk/svelte/meter"

  export type MeterProps = PartProps<ComponentProps<typeof SdkMeter>> & SpeedProps & { high?: number }
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, speed, style, high, value, ...rest }: MeterProps = $props()
  useSpeed(() => speed)
  const classes = @@CLASS(Meter)
</script>

<SdkMeter data-high={high !== undefined && value > high ? "" : undefined} {...rest} {value} style={withSpeedStyle(style, speedValue(speed))} class={cn(classes, className)} />
