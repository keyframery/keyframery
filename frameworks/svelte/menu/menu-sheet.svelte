<script lang="ts" generics="Payload = unknown">
  import { getContext, type ComponentProps } from "svelte"
  import { MenuContent as SdkContent } from "@ui-sdk/svelte/menu"
  import { useInheritedSpeed, withSpeedStyle, type PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import MenuItems from "./menu-items.svelte"
  import { contextMenuMotion, primitiveSheet, sheetLook } from "./classes"
  import { menuSharedKey, type MenuShared } from "./context"

  let { sideOffset, class: className, style, children: content, ...rest }: PartProps<ComponentProps<typeof SdkContent<Payload>>> = $props()

  const shared = getContext<MenuShared | undefined>(menuSharedKey)
  const speed = useInheritedSpeed()
  const fromPointer = $derived(shared?.fromPointer ?? false)
</script>

<SdkContent
  {...rest}
  sideOffset={sideOffset ?? (fromPointer ? 2 : 6)}
  class={cn(primitiveSheet, cn(sheetLook, fromPointer && contextMenuMotion, className))}
  style={withSpeedStyle(style, speed())}
>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if shared?.items}
      <MenuItems items={shared.items} />
    {/if}
  {/snippet}
</SdkContent>
