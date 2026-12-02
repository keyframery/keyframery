<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps, SpeedProps } from "$lib/keyframery"

  import { parts } from "./parts"

  export type StepperProps = PartProps<ComponentProps<typeof parts.Root>> & SpeedProps
</script>

<script lang="ts">
  import { useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  import { stepperClass } from "./classes"

  let { value = $bindable(), class: className, style, speed, ...rest }: StepperProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<parts.Root {...rest} bind:value class={cn(stepperClass, className)} style={withSpeedStyle(style, readSpeed())} />

<style>
  :global {
    @keyframes kf-stepper-check{from{stroke-dashoffset:1}}
  }
</style>
