<script lang="ts">
// Controlled
// Pass `collapsed` and `onCollapsedChange` to drive it from your own state, like a saved setting.

import { Home, Inbox } from "@lucide/svelte"
import { Button } from "$lib/components/keyframery/button"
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

let collapsed = $state(false)

function setCollapsed(next: typeof collapsed | ((previous: typeof collapsed) => typeof collapsed)) {
  collapsed = typeof next === "function" ? next(collapsed) : next
}
</script>

<SidebarProvider collapsed={collapsed} onCollapsedChange={setCollapsed} mobileBreakpoint={420} class="h-[220px] w-full max-w-[520px] overflow-hidden rounded-[14px] border bg-background">
  <Sidebar>
    <SidebarContent class="pt-2">
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive tooltip="Home">
                <Home />
                <SidebarLabel>Home</SidebarLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Inbox">
                <Inbox />
                <SidebarLabel>Inbox</SidebarLabel>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
  <SidebarInset class="flex flex-col items-start gap-3 p-5">
    <span class="text-[13px] text-muted-foreground">collapsed: {String(collapsed)}</span>
    <Button size="sm" onclick={() => setCollapsed(!collapsed)}>{collapsed ? "Expand" : "Collapse"}</Button>
  </SidebarInset>
</SidebarProvider>
