<script lang="ts">
  import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import { SidebarAccount, WorkspaceSwitcher } from "./account"
  import NavEntry from "./nav-entry.svelte"
  import { nav } from "./routes"
  import { useRouter } from "./router.svelte"

  const router = useRouter()
  let groups = $derived(nav.map((group) => ({
    ...group,
    items: group.items.filter((item) => router.exists(item.to)),
  })).filter((group) => group.items.length))
</script>

<Sidebar
  aria-label="Main navigation"
  class={cn(
    "sticky top-0 h-svh data-mobile:fixed data-mobile:h-svh",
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
  <SidebarContent class="pt-2">
    {#each groups as group (group.label)}
      <SidebarGroup>
        <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {#each group.items as item (item.to)}
              <NavEntry {item} />
            {/each}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    {/each}
  </SidebarContent>
  <SidebarFooter>
    <SidebarAccount />
  </SidebarFooter>
</Sidebar>
