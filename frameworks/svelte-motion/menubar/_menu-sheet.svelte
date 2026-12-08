<script lang="ts" generics="Payload = unknown">
  import { MenuContent as SdkContent } from "@ui-sdk/svelte/menu"
  import { getContext } from "svelte"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import type { MenuContentProps } from "./menu-content.svelte"
  import MenuItems from "./menu-items.svelte"
  import { menubarDataKey, type MenubarData } from "./context"

  let { class: className, style, children: content, sideOffset = 6, align = "start", ...rest }: MenuContentProps<Payload> = $props()
  const data = getContext<MenubarData | undefined>(menubarDataKey)
  const speed = useInheritedSpeed()
</script>

<SdkContent {...rest} {sideOffset} {align} class={cn("group/kf-menu origin-(--transform-origin) relative isolate [anchor-scope:--kf-hl] before:pointer-events-none before:absolute before:-z-10 before:hidden before:[position-anchor:--kf-hl] before:top-[anchor(top)] before:right-[anchor(right)] before:bottom-[anchor(bottom)] before:left-[anchor(left)] before:[transition:top_calc(260ms*var(--kf-speed,1))_var(--ease-spring),right_calc(260ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(260ms*var(--kf-speed,1))_var(--ease-spring),left_calc(260ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(150ms*var(--kf-speed,1))_var(--ease-house)] has-[[data-highlighted],[data-slot=menu-trigger][data-open]]:before:block starting:before:opacity-0 motion-reduce:before:[transition:none]! m-0 max-h-(--available-height) min-w-44 overflow-y-auto overscroll-contain border-0 p-1.5 outline-none rounded-[var(--menubar-radius,14px)] bg-[var(--menubar-surface,var(--popover))] text-[color:var(--menubar-ink,var(--popover-foreground))] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-8px_rgb(0_0_0/0.18)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-8px_rgb(0_0_0/0.7)] before:rounded-[var(--menubar-item-radius,8px)] before:bg-[var(--menubar-highlight,var(--accent))] has-[[data-destructive][data-highlighted]]:before:bg-[color-mix(in_oklab,var(--menubar-danger,var(--destructive))_10%,transparent)] has-[[data-disabled][data-highlighted]]:before:bg-[color-mix(in_oklab,var(--menubar-highlight,var(--accent))_50%,transparent)]", className)} style={withSpeedStyle(style, speed())}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if data?.items}
      <MenuItems items={data.items} />
    {/if}
  {/snippet}
</SdkContent>
