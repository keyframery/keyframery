<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { itemValueKey, parts } from "./parts"

  export type StepperConnectorProps = Omit<PartProps<ComponentProps<typeof parts.Connector>>, "value"> & {
    value?: string
  }
</script>

<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "$lib/utils"

  import { connectorClass } from "./classes"

  let { value, class: className, ...rest }: StepperConnectorProps = $props()
  const readItemValue = getContext<(() => string) | undefined>(itemValueKey)
</script>

<parts.Connector {...rest} value={value ?? readItemValue?.() ?? ""} class={cn(connectorClass, className)} />
