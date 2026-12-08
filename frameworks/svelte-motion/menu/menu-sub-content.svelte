<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuSubContent as SdkSubContent } from "@ui-sdk/svelte/menu"
  import { useInheritedSpeed, withSpeedStyle, type PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { primitiveSheet, sheetLook } from "./classes"

  export type MenuSubContentProps<Payload = unknown> = PartProps<ComponentProps<typeof SdkSubContent<Payload>>>
</script>

<script lang="ts" generics="Payload = unknown">
  let { sideOffset = 8, class: className, style, ...rest }: MenuSubContentProps<Payload> = $props()
  const speed = useInheritedSpeed()
</script>

<SdkSubContent {...rest} {sideOffset} class={cn(primitiveSheet, cn(sheetLook, className))} style={withSpeedStyle(style, speed())} />
