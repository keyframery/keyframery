<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { parts } from "./parts"

  export type StepperDescriptionProps = PartProps<ComponentProps<typeof parts.Description>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  import { descriptionClass } from "./classes"

  let { class: className, ...rest }: StepperDescriptionProps = $props()
</script>

<parts.Description {...rest} class={cn(descriptionClass, className)} />
