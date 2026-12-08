<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, MotionSpeed } from "$lib/keyframery"
  import { groupParts as parts } from "./parts"

  type OwnProps = { speed?: Speed }

  export type AttachmentGroupProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A row of attachments that scrolls sideways when the files do not fit. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, speed, ...rest }: AttachmentGroupProps = $props()

  const base = "flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain p-1 [--attachment-gap:0.5rem] [scrollbar-width:none] *:data-[slot=attachment]:flex-none"
</script>

<MotionSpeed {speed}>
  <parts.Root {...rest} class={cn(base, className)} children={content} />
</MotionSpeed>
