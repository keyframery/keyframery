<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, titleClass } from "./parts"

  export type ToolCallTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: ToolCallTitleProps = $props()

</script>

<parts.Title {...rest} class={cn(titleClass, className)} />
