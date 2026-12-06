<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuItem, useSidebar } from "$lib/components/keyframery/sidebar"
  import { Tooltip, TooltipContent, TooltipTrigger } from "$lib/components/keyframery/tooltip"
  import { cn } from "$lib/utils"

  import { SidebarAccount, WorkspaceSwitcher } from "./account"
  import GroupMenu from "./group-menu.svelte"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import NavEntry from "./nav-entry.svelte"
  import NavigationGroup from "./navigation-group.svelte"
  import type { NavGroup } from "./routes"
  import { useRouter } from "./router.svelte"
  import { isActive, navigation } from "./shell-nav"
  import { useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  const sidebar = useSidebar()
  const t = useT()
  let groups = $derived(navigation(router))
  let activeGroup = $derived(groups.find((group) => group.items.some(({ to }) => isActive(router.path, to))) ?? groups[0])
  let selection = $state<{ path: string; label?: NavGroup["label"] }>()
  $effect(() => {
    void router.path
    selection = undefined
  })

  let groupLabel = $derived(selection?.path === router.path ? selection.label : activeGroup?.label)
  let group = $derived(groups.find(({ label }) => label === groupLabel) ?? activeGroup)
  const choose = (label?: NavGroup["label"]) => { selection = { path: router.path, label } }
  let isRail = $derived(sidebar.collapsed && !sidebar.isMobile)
  let isTwoColumn = $derived(store.state.appearance.layout === "two-column" && !sidebar.isMobile && !isRail)
  let hidden = $derived(store.state.appearance.layout === "horizontal" && !sidebar.isMobile)
  let navViewport = $state<HTMLDivElement>()

  $effect(() => {
    void router.path
    void groupLabel
    const viewport = navViewport
    if (!viewport || hidden || isRail || (sidebar.isMobile && !sidebar.openMobile)) return
    const reveal = () => {
      const active = viewport.querySelector<HTMLElement>('[aria-current="page"]')
      if (!active) return
      const row = active.getBoundingClientRect()
      const bounds = viewport.getBoundingClientRect()
      const style = getComputedStyle(viewport)
      const above = row.top - bounds.top - (parseFloat(style.scrollPaddingTop) || 0)
      const below = row.bottom - bounds.bottom + (parseFloat(style.scrollPaddingBottom) || 0)
      if (above < 0 || below > 0) viewport.scrollBy({ top: above < 0 ? above : below })
    }
    const frame = requestAnimationFrame(reveal)
    const afterExpand = (event: TransitionEvent) => { if (event.propertyName === "height") reveal() }
    viewport.addEventListener("transitionend", afterExpand)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener("transitionend", afterExpand)
    }
  })
</script>

{#if !hidden}
  <Sidebar
    aria-label={t("Main navigation")}
    class={cn(
      "sticky top-0 h-svh max-md:not-data-mobile:hidden data-mobile:fixed data-mobile:h-svh",
      "rtl:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock))] rtl:data-mobile:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock))] rtl:group-data-[sidebar-style=floating]/shell:not-data-mobile:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock)-0.5rem)]",
      "rtl:data-mobile:right-0 rtl:data-mobile:left-auto rtl:data-mobile:translate-x-[calc(100%+48px)] rtl:data-mobile:data-open:translate-x-0",
      "rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(0_0_0/0.07)] dark:rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(255_255_255/0.07)]",
      "group-data-[sidebar-style=inset]/shell:not-data-mobile:bg-transparent group-data-[sidebar-style=inset]/shell:not-data-mobile:shadow-none",
      "group-data-[sidebar-style=floating]/shell:not-data-mobile:m-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:h-[calc(100svh-1rem)] group-data-[sidebar-style=floating]/shell:not-data-mobile:top-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:rounded-[14px]",
      "group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-background group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-12px_rgb(0_0_0/0.16)]",
      "dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-card dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-12px_rgb(0_0_0/0.7)]",
    )}
  >
    <SidebarHeader class="h-auto px-2 pt-2 pb-1">
      <WorkspaceSwitcher />
    </SidebarHeader>
    {#if isTwoColumn && group}
      <div class="flex min-h-0 flex-1 border-t border-border">
        <div class="flex w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto border-e border-border py-2">
          {#each groups as entry (entry.label)}
            {@const Glyph = entry.icon}
            <Tooltip>
              <TooltipTrigger>
                {#snippet render({ props })}
                  <Button {...props} variant="ghost" size="icon" aria-label={t(entry.label)} aria-pressed={entry.label === group.label} class={cn("aria-pressed:bg-foreground/10", typeof props.class === "string" && props.class)} onclick={() => choose(entry.label)}>
                    <Glyph {...icon} />
                  </Button>
                {/snippet}
              </TooltipTrigger>
              <TooltipContent side={store.state.appearance.dir === "rtl" ? "left" : "right"}>{t(entry.label)}</TooltipContent>
            </Tooltip>
          {/each}
        </div>
        <SidebarContent class="min-h-0 scroll-py-2 pt-2">
          {#snippet render({ props, state, children })}
            <div bind:this={navViewport} {...props}>{@render children?.(state)}</div>
          {/snippet}
          <SidebarGroup>
            <SidebarGroupLabel>{t(group.label)}</SidebarGroupLabel>
            <SidebarMenu>
              {#each group.items as item (item.to)}
                <NavEntry {item} />
              {/each}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </div>
    {:else}
      <SidebarContent class={cn("min-h-0 gap-2 scroll-py-2 pt-2", isRail && "gap-1")}>
        {#snippet render({ props, state, children })}
          <div bind:this={navViewport} {...props}>{@render children?.(state)}</div>
        {/snippet}
        {#if isRail}
          <SidebarMenu>
            {#each groups as entry (entry.label)}
              <SidebarMenuItem><GroupMenu group={entry} rail /></SidebarMenuItem>
            {/each}
          </SidebarMenu>
        {:else}
          {#each groups as entry (entry.label)}
            <NavigationGroup group={entry} open={entry.label === groupLabel} onOpenChange={(open) => choose(open ? entry.label : undefined)} />
          {/each}
        {/if}
      </SidebarContent>
    {/if}
    <SidebarFooter>
      <SidebarAccount />
    </SidebarFooter>
  </Sidebar>
{/if}
