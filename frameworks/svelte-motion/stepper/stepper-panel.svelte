<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { parts } from "./parts"

  export type StepperPanelProps = PartProps<ComponentProps<typeof parts.Panel>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  import { panelClass } from "./classes"

  let { class: className, ...rest }: StepperPanelProps = $props()
</script>

<parts.Panel {...rest} class={cn(panelClass, className)} />
