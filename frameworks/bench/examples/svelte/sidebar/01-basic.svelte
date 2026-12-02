<script lang="ts">
// Basic
// Mark the current page with `isActive`. The highlight glides to it.

import { Calendar, Home, Inbox, Search } from "@lucide/svelte"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarInset,
  SidebarLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "$lib/components/keyframery/sidebar"

const pages = [
  { title: "Home", icon: Home },
  { title: "Inbox", icon: Inbox },
  { title: "Calendar", icon: Calendar },
  { title: "Search", icon: Search },
]

let active = $state("Home")

function setActive(next: typeof active | ((previous: typeof active) => typeof active)) {
  active = typeof next === "function" ? next(active) : next
}
</script>

<SidebarProvider mobileBreakpoint={420} class="h-[280px] w-full max-w-[520px] overflow-hidden rounded-[14px] border bg-background">
  <Sidebar>
    <SidebarContent class="pt-2">
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {#each pages as page (page.title)}
              <SidebarMenuItem>
                <SidebarMenuButton isActive={active === page.title} onclick={() => setActive(page.title)}>
                  <page.icon></page.icon>
                  <SidebarLabel>{page.title}</SidebarLabel>
                </SidebarMenuButton>
              </SidebarMenuItem>
            {/each}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
  <SidebarInset class="p-5 text-[15px] font-semibold">{active}</SidebarInset>
</SidebarProvider>
