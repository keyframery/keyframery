<script lang="ts">
// Icon rail
// `SidebarTrigger` narrows the sidebar to its icons and back. On the rail, `tooltip` names each item.

import { Home, Inbox, Settings } from "@lucide/svelte"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "$lib/components/keyframery/sidebar"

const items = [
  { title: "Home", icon: Home },
  { title: "Inbox", icon: Inbox },
  { title: "Settings", icon: Settings },
]
</script>

<SidebarProvider defaultCollapsed mobileBreakpoint={420} class="h-[260px] w-full max-w-[520px] overflow-hidden rounded-[14px] border bg-background">
  <Sidebar>
    <SidebarHeader>
      <SidebarTrigger />
    </SidebarHeader>
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {#each items as item, i (item.title)}
              <SidebarMenuItem>
                <SidebarMenuButton isActive={i === 0} tooltip={item.title}>
                  <item.icon></item.icon>
                  <SidebarLabel>{item.title}</SidebarLabel>
                </SidebarMenuButton>
              </SidebarMenuItem>
            {/each}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
  <SidebarInset class="p-5 text-[13px] text-muted-foreground">Press the button at the top to widen it.</SidebarInset>
</SidebarProvider>
