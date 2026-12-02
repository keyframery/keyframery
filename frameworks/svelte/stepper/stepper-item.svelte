<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { itemValueKey, parts } from "./parts"

  export type StepperItemProps = PartProps<ComponentProps<typeof parts.Item>>
</script>

<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "$lib/utils"

  import { itemClass } from "./classes"

  let { value, class: className, ...rest }: StepperItemProps = $props()
  setContext(itemValueKey, () => value)
</script>

<parts.Item {...rest} {value} class={cn(itemClass, className)} />
