<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, labelClass } from "./parts"

  export type ToolCallLabelProps = PartProps<ComponentProps<typeof parts.Caption>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: ToolCallLabelProps = $props()

</script>

<parts.Caption {...rest} class={cn(labelClass, className)} />
