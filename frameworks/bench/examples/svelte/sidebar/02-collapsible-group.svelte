<script lang="ts">
// Collapsible group
// Pass `collapsible` to a group and its label folds it away. `SidebarMenuBadge` shows a count.

import { FolderClosed, Inbox, Star } from "@lucide/svelte"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "$lib/components/keyframery/sidebar"
</script>

<SidebarProvider mobileBreakpoint={420} class="h-[300px] w-full max-w-[520px] overflow-hidden rounded-[14px] border bg-background">
  <Sidebar>
    <SidebarContent class="pt-2">
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive>
                <Inbox />
                <SidebarLabel>Inbox</SidebarLabel>
                <SidebarMenuBadge text={12} />
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <Star />
                <SidebarLabel>Starred</SidebarLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      <SidebarGroup collapsible defaultOpen>
        <SidebarGroupLabel>Projects</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {#each ["Website", "Mobile app", "Brand"] as name (name)}
              <SidebarMenuItem>
                <SidebarMenuButton>
                  <FolderClosed />
                  <SidebarLabel>{name}</SidebarLabel>
                </SidebarMenuButton>
              </SidebarMenuItem>
            {/each}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
  <SidebarInset />
</SidebarProvider>
