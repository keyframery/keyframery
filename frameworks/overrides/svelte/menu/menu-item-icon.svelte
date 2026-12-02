<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuItemIcon as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type MenuItemIconProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "flex size-4 shrink-0 items-center justify-center text-muted-foreground [&>svg]:size-4 in-data-destructive:text-current in-data-highlighted:text-current rtl:data-mirror:-scale-x-100"
</script>

<script lang="ts">
  let { class: className, ...rest }: MenuItemIconProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
