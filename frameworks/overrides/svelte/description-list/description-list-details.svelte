<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DescriptionListDetailsProps = PartProps<ComponentProps<typeof parts.Details>>
</script>

<script lang="ts">
  /* The value cell: the value, then any actions at its end. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DescriptionListDetailsProps = $props()

  const base = "flex min-h-7 min-w-0 items-center gap-2 text-[color:var(--description-list-ink,var(--foreground))] tabular-nums"
</script>

<parts.Details {...rest} class={cn(base, className)} children={content} />
