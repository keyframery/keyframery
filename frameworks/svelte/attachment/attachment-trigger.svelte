<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AttachmentTriggerProps = PartProps<ComponentProps<typeof parts.Trigger>>
</script>

<script lang="ts">
  /* A button over the whole attachment, to open or preview the file. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AttachmentTriggerProps = $props()

  const base = "absolute inset-0 z-10 cursor-pointer rounded-[inherit] outline-none"
</script>

<parts.Trigger {...rest} class={cn(base, className)} children={content} />
