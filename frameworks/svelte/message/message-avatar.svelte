<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { avatarClass, MessageAvatarPart } from "./parts"

  export type MessageAvatarProps = PartProps<ComponentProps<typeof MessageAvatarPart>>
</script>

<script lang="ts">
  /* A round picture at the foot of the turn; it pops in as the first line lands. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: MessageAvatarProps = $props()
</script>

<MessageAvatarPart {...rest} class={cn(avatarClass, className)} children={content} />
