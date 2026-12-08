<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { footerClass, MessageFooterPart } from "./parts"

  export type MessageFooterProps = PartProps<ComponentProps<typeof MessageFooterPart>>
</script>

<script lang="ts">
  /* Read receipts, "Edited", a time: under the last bubble, last to rise. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: MessageFooterProps = $props()
</script>

<MessageFooterPart {...rest} class={cn(footerClass, className)} children={content} />
