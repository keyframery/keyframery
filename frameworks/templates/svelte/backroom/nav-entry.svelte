<script lang="ts">
  import { ChevronRight } from "@lucide/svelte"
  import { CollapsibleTrigger } from "@ui-sdk/svelte/collapsible"
  import { untrack } from "svelte"

  import { Collapsible, CollapsiblePanel } from "$lib/components/keyframery/collapsible"
  import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { SidebarLabel, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar } from "$lib/components/keyframery/sidebar"
  import { Tooltip, TooltipContent, TooltipTrigger } from "$lib/components/keyframery/tooltip"

  import { icon } from "./kit"
  import type { NavItem } from "./routes"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { item }: { item: NavItem } = $props()
  const router = useRouter()
  const store = useStore()
  const sidebar = useSidebar()

  const isActive = (path: string, to: string) => path === to || (to !== "/" && path.startsWith(`${to}/`))
  let rail = $derived(sidebar.collapsed && !sidebar.isMobile)
  let children = $derived((item.children ?? []).filter((child) => router.exists(child.to)))
  let Glyph = $derived(item.icon)
  let count = $derived(item.badge?.(store.state) ?? 0)
  let activeChild = $derived(children.find((child) => (child.to === item.to ? router.path === child.to : isActive(router.path, child.to))))
  let open = $state(untrack(() => !!activeChild))

  $effect(() => {
    if (activeChild) open = true
  })
</script>

{#snippet face()}
  {#if Glyph}<Glyph {...icon} class="rtl:[&.lucide-chevron-right]:-scale-x-100" />{/if}
  <SidebarLabel>{item.label}</SidebarLabel>
  {#if count > 0}<SidebarMenuBadge aria-label={`${count} to do`} text={count} />{/if}
{/snippet}

<SidebarMenuItem>
  {#if !children.length}
    {#if rail}
      <Tooltip>
        <TooltipTrigger aria-label={item.label}>
          {#snippet render({ props })}
            <SidebarMenuButton {...props} {...linkProps(router, item.to)} isActive={isActive(router.path, item.to)}>
              {@render face()}
            </SidebarMenuButton>
          {/snippet}
        </TooltipTrigger>
        <TooltipContent side="right">{count > 0 ? `${item.label} · ${count}` : item.label}</TooltipContent>
      </Tooltip>
    {:else}
      <SidebarMenuButton {...linkProps(router, item.to)} isActive={isActive(router.path, item.to)}>
        {@render face()}
      </SidebarMenuButton>
    {/if}
  {:else if rail}
    <Menu>
      <MenuTrigger aria-label={item.label}>
        {#snippet render({ props })}
          <SidebarMenuButton {...props} isActive={!!activeChild}>
            {@render face()}
          </SidebarMenuButton>
        {/snippet}
      </MenuTrigger>
      <MenuContent side="right" align="start" class="w-56">
        <MenuGroup>
          <MenuGroupLabel>{item.label}</MenuGroupLabel>
          {#each children as child (child.to)}
            {@const link = linkProps(router, child.to)}
            <MenuItem>
              {#snippet render({ props })}
                <a {...props} href={link.href} aria-current={child === activeChild ? "page" : undefined}
                  onclick={link.onclick}>
                  {child.label}
                </a>
              {/snippet}
            </MenuItem>
          {/each}
        </MenuGroup>
      </MenuContent>
    </Menu>
  {:else}
    <Collapsible bind:open>
      <CollapsibleTrigger>
        {#snippet render({ props })}
          <SidebarMenuButton {...props} class="group/nav-parent">
            {@render face()}
            <ChevronRight {...icon} class="ms-auto size-3.5 text-muted-foreground transition-[rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring group-data-[panel-open]/nav-parent:rotate-90 rtl:-scale-x-100 motion-reduce:transition-none" />
          </SidebarMenuButton>
        {/snippet}
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <SidebarMenu class="relative ms-[1.375rem] mt-px border-s border-border ps-2">
          {#each children as child (child.to)}
            <SidebarMenuItem>
              <SidebarMenuButton {...linkProps(router, child.to)} isActive={child === activeChild} class="h-7 text-[12.5px]">
                <SidebarLabel>{child.label}</SidebarLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>
          {/each}
        </SidebarMenu>
      </CollapsiblePanel>
    </Collapsible>
  {/if}
</SidebarMenuItem>
