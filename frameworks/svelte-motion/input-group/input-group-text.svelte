<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type InputGroupTextProps = PartProps<ComponentProps<typeof parts.Text>>
</script>

<script lang="ts">
  /* Plain words in an addon: a unit, a prefix like https://, a hint. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: InputGroupTextProps = $props()

  const base = "inline-flex items-center gap-1.5 whitespace-nowrap text-[color:var(--input-group-muted,var(--muted-foreground))] [&_svg]:size-4"
</script>

<parts.Text {...rest} class={cn(base, className)} children={content} />
