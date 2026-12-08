<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CardDescriptionProps = PartProps<ComponentProps<typeof parts.Description>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CardDescriptionProps = $props()

  const base = "text-[13px] leading-5 text-[color:var(--card-muted,var(--muted-foreground))]"
</script>

<parts.Description {...rest} class={cn(base, className)} children={content} />
