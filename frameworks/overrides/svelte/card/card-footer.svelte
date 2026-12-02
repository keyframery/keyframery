<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CardFooterProps = PartProps<ComponentProps<typeof parts.Footer>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CardFooterProps = $props()

  const base = "flex items-center gap-2 px-[var(--card-padding,1.25rem)]"
</script>

<parts.Footer {...rest} class={cn(base, className)} children={content} />
