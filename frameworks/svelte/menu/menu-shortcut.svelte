<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuShortcut as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type MenuShortcutProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "ms-auto ps-5 text-[12px] leading-4 tracking-[0.04em] text-muted-foreground"
</script>

<script lang="ts">
  let { class: className, ...rest }: MenuShortcutProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
