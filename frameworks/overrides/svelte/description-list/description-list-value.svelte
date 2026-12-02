<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DescriptionListValueProps = PartProps<ComponentProps<typeof parts.Value>>
</script>

<script lang="ts">
  /* The value itself; truncated, it carries its full text as a title. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DescriptionListValueProps = $props()

  const base = "min-w-0 flex-1 [overflow-wrap:anywhere] data-truncate:truncate"
</script>

<parts.Value {...rest} class={cn(base, className)} children={content} />
