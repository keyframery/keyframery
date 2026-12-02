<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CodeBlockHeaderProps = PartProps<ComponentProps<typeof parts.Header>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CodeBlockHeaderProps = $props()

  const base = "flex h-10 min-w-0 shrink-0 items-center gap-2 border-b border-border/70 ps-3.5 pe-1.5 text-[color:var(--code-block-muted,var(--muted-foreground))] group-data-[size=sm]/code-block:h-8 group-data-[size=sm]/code-block:ps-3 group-data-[variant=destructive]/code-block:text-destructive"
</script>

<parts.Header {...rest} class={cn(base, className)} children={content} />
