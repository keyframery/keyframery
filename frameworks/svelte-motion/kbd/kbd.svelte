<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { KbdRoot, kbdKey, kbdMotion } from "./parts"

  type OwnProps = { pressed?: boolean; speed?: Speed }

  export type KbdProps = Omit<PartProps<ComponentProps<typeof KbdRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One keyboard key. Style `data-pressed` for the pressed look; `pressed` draws it pressed in. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, pressed, speed, ...rest }: KbdProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<KbdRoot {...rest} {pressed} style={withSpeedStyle(style, readSpeed())} class={cn(kbdMotion, kbdKey, className)} children={content} />
