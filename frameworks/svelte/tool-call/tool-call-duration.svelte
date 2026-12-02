<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, durationClass } from "./parts"

  export type ToolCallDurationProps = PartProps<ComponentProps<typeof parts.Duration>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: ToolCallDurationProps = $props()

</script>

<parts.Duration {...rest} class={cn(durationClass, className)} />
