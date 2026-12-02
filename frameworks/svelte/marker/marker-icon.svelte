<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { iconLook, iconMotion, MarkerIconPart } from "./parts"

  export type MarkerIconProps = PartProps<ComponentProps<typeof MarkerIconPart>>
</script>

<script lang="ts">
  /* The icon repeats what the words say, so it is hidden from screen readers. Pops in when done. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: MarkerIconProps = $props()
</script>

<MarkerIconPart {...rest} class={cn(iconMotion, iconLook, className)} children={content} />
