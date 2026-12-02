<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DescriptionListActionsProps = PartProps<ComponentProps<typeof parts.Actions>>
</script>

<script lang="ts">
  /* Buttons or links that act on the value. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DescriptionListActionsProps = $props()

  const base = "-my-1 ml-auto flex shrink-0 items-center gap-1"
</script>

<parts.Actions {...rest} class={cn(base, className)} children={content} />
