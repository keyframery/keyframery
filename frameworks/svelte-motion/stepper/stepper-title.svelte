<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { parts } from "./parts"

  export type StepperTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  import { titleClass } from "./classes"

  let { class: className, ...rest }: StepperTitleProps = $props()
</script>

<parts.Title {...rest} class={cn(titleClass, className)} />
