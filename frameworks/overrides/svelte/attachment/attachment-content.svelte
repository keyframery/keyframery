<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AttachmentContentProps = PartProps<ComponentProps<typeof parts.Content>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AttachmentContentProps = $props()

  const base = "flex max-w-full min-w-0 flex-1 flex-col gap-1 group-data-[orientation=vertical]/attachment:px-1"
</script>

<parts.Content {...rest} class={cn(base, className)} children={content} />
