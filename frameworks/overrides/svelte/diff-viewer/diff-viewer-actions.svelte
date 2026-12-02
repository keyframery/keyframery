<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DiffViewerActionsProps = PartProps<ComponentProps<typeof parts.Actions>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DiffViewerActionsProps = $props()

  const base = "ms-auto flex shrink-0 items-center gap-1.5"
</script>

<parts.Actions {...rest} class={cn(base, className)} children={content} />
