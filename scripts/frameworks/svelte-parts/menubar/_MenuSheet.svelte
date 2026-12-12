<script lang="ts" generics="Payload = unknown">
  import { MenuContent as SdkContent } from "@ui-sdk/svelte/menu"
  import { getContext } from "svelte"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import type { MenuContentProps } from "./menu-content.svelte"
  import MenuItems from "./menu-items.svelte"
  import { menubarDataKey, type MenubarData } from "./context"
  @@MOVES(MenuContent)

  let { class: className, style, children: content, sideOffset = 6, align = "start", ...rest }: MenuContentProps<Payload> = $props()
  const data = getContext<MenubarData | undefined>(menubarDataKey)
  const speed = useInheritedSpeed()
</script>

<SdkContent {...rest} @@ATTACH {sideOffset} {align} class={cn(@@CLASS(MenuContent,0), className)} style={withSpeedStyle(style, speed())}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if data?.items}
      <MenuItems items={data.items} />
    {/if}
  {/snippet}
</SdkContent>
