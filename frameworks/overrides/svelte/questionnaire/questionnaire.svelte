<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type QuestionnaireProps = PartProps<ComponentProps<typeof parts.Root>> & SpeedProps
</script>

<script lang="ts">
  import { useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { parts, rootClass } from "./parts"

  let { speed, style, class: className, value = $bindable(), item = $bindable(), ...rest }: QuestionnaireProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<parts.Root novalidate {...rest} bind:value bind:item class={cn(rootClass, className)} style={withSpeedStyle(style, readSpeed())} />

<style>
  @keyframes -global-kf-questionnaire-error { from { opacity: 0; translate: 0 -4px; filter: blur(calc(3px*var(--kf-flourish,1))) } }
</style>
