<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { parts } from "./parts"

  export type StepperStepProps = PartProps<ComponentProps<typeof parts.Step>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  import { stepClass } from "./classes"

  let { value, class: className, ...rest }: StepperStepProps = $props()
</script>

<!-- React supplies the button element in both modes. UI SDK supplies role=none when read only. -->
<parts.Step {...rest} {value} class={cn(stepClass, className)} />
