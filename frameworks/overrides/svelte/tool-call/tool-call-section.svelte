<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, sectionClass } from "./parts"

  export type ToolCallSectionProps = Omit<PartProps<ComponentProps<typeof parts.Section>>, "kind"> & { kind?: "input" | "output" | "error" }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: ToolCallSectionProps = $props()

</script>

<parts.Section {...rest} class={cn(sectionClass, className)} />
