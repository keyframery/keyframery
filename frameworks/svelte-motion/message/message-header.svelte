<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { headerClass, MessageHeaderPart } from "./parts"

  export type MessageHeaderProps = PartProps<ComponentProps<typeof MessageHeaderPart>>
</script>

<script lang="ts">
  /* The sender and the time, small, above the first bubble. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: MessageHeaderProps = $props()
</script>

<MessageHeaderPart {...rest} class={cn(headerClass, className)} children={content} />
