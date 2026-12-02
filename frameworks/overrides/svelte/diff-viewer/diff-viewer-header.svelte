<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DiffViewerHeaderProps = PartProps<ComponentProps<typeof parts.Header>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DiffViewerHeaderProps = $props()

  const base = "flex h-11 min-w-0 shrink-0 items-center gap-2.5 border-b border-border/70 ps-3.5 pe-2 text-muted-foreground"
</script>

<parts.Header {...rest} class={cn(base, className)} children={content} />
