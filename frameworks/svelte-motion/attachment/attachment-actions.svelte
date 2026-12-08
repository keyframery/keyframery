<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AttachmentActionsProps = PartProps<ComponentProps<typeof parts.Actions>>
</script>

<script lang="ts">
  /* A row of actions; an action marked data-action="remove" removes the attachment. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AttachmentActionsProps = $props()

  const base = "relative z-20 flex shrink-0 items-center gap-0.5 group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-2.5 group-data-[orientation=vertical]/attachment:right-2.5"
</script>

<parts.Actions {...rest} class={cn(base, className)} children={content} />
