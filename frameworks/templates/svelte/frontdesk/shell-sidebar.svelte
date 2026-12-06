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
  let chosen = $state<NavGroup["label"]>()
  $effect(() => {
    void router.path
    chosen = undefined
  })

  let group = $derived(groups.find(({ label }) => label === chosen) ?? activeGroup)
  let isRail = $derived(sidebar.collapsed && !sidebar.isMobile)
  let isTwoColumn = $derived(store.state.appearance.layout === "two-column" && !sidebar.isMobile && !isRail)
  let hidden = $derived(store.state.appearance.layout === "horizontal" && !sidebar.isMobile)
</script>

{#if !hidden}
  <Sidebar
    aria-label={t("Main navigation")}
    class={cn(
      "sticky top-0 h-svh max-md:not-data-mobile:hidden data-mobile:fixed data-mobile:h-svh",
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
                  <Button {...props} variant="ghost" size="icon" aria-label={t(entry.label)} aria-pressed={entry.label === group.label} class={cn("aria-pressed:bg-foreground/10", typeof props.class === "string" && props.class)} onclick={() => (chosen = entry.label)}>
                    <Glyph {...icon} />
                  </Button>
                {/snippet}
              </TooltipTrigger>
              <TooltipContent side={store.state.appearance.dir === "rtl" ? "left" : "right"}>{t(entry.label)}</TooltipContent>
            </Tooltip>
          {/each}
        </div>
        <SidebarContent class="pt-2">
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
      <SidebarContent class={cn("pt-2", isRail && "gap-1")}>
        {#if isRail}
          <SidebarMenu>
            {#each groups as entry (entry.label)}
              <SidebarMenuItem><GroupMenu group={entry} rail /></SidebarMenuItem>
            {/each}
          </SidebarMenu>
        {:else}
          {#each groups as entry (entry.label)}
            <NavigationGroup group={entry} active={entry === activeGroup} />
          {/each}
        {/if}
      </SidebarContent>
    {/if}
    <SidebarFooter>
      <SidebarAccount />
    </SidebarFooter>
  </Sidebar>
{/if}
