<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, nameClass } from "./parts"

  export type ToolCallNameProps = PartProps<ComponentProps<typeof parts.Name>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: ToolCallNameProps = $props()

</script>

<parts.Name {...rest} class={cn(nameClass, className)} />
