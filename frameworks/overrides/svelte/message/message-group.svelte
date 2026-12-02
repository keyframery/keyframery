<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { groupLook, MessageGroupRoot } from "./parts"

  type OwnProps = {
    speed?: Speed
  }

  export type MessageGroupProps = Omit<PartProps<ComponentProps<typeof MessageGroupRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Stacks messages. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, speed, ...rest }: MessageGroupProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<MessageGroupRoot {...rest} style={withSpeedStyle(style, readSpeed())} class={cn(groupLook, className)} children={content} />
