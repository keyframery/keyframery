<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { contentClass, MessageContentPart } from "./parts"

  export type MessageContentProps = PartProps<ComponentProps<typeof MessageContentPart>>
</script>

<script lang="ts">
  /* The bubbles and attachments; they rise in a beat after the header. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: MessageContentProps = $props()
</script>

<MessageContentPart {...rest} class={cn(contentClass, className)} children={content} />
