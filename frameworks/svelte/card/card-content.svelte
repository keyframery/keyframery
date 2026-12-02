<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CardContentProps = PartProps<ComponentProps<typeof parts.Content>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CardContentProps = $props()

  const base = "px-[var(--card-padding,1.25rem)] text-[13px]"
</script>

<parts.Content {...rest} class={cn(base, className)} children={content} />
