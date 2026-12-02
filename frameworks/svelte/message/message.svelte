<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { messageClass, MessageRoot } from "./parts"

  type OwnProps = {
    /** `"start"` for the other person, `"end"` for your own: the avatar and bubbles move across. */
    align?: "start" | "end"
    speed?: Speed
  }

  export type MessageProps = Omit<PartProps<ComponentProps<typeof MessageRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One turn of a conversation. `align="end"` mirrors your own messages to the other side. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, align, speed, ...rest }: MessageProps = $props()
  const readSpeed = useSpeed(() => speed)

</script>

<MessageRoot {...rest} {align} style={withSpeedStyle(style, readSpeed())} class={cn(messageClass, className)} children={content} />
