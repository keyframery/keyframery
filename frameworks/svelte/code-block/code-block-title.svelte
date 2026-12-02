<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CodeBlockTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  /* A filename or a label, with an optional 14px icon before it. It truncates. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CodeBlockTitleProps = $props()

  const base = "flex min-w-0 items-center gap-1.5 truncate text-[length:var(--code-block-font,12.5px)] leading-none font-medium text-foreground [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-[color:var(--code-block-muted,var(--muted-foreground))] group-data-[variant=destructive]/code-block:text-destructive"
</script>

<parts.Title {...rest} class={cn(base, className)} children={content} />
