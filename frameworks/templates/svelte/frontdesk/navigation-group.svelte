<script lang="ts">
  import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu } from "$lib/components/keyframery/sidebar"

  import { useT } from "./i18n"
  import NavEntry from "./nav-entry.svelte"
  import type { NavGroup } from "./routes"

  let { group, open, onOpenChange }: { group: NavGroup; open: boolean; onOpenChange: (open: boolean) => void } = $props()
  const t = useT()
</script>

<SidebarGroup collapsible {open} {onOpenChange}>
  <SidebarGroupLabel>{t(group.label)}</SidebarGroupLabel>
  <SidebarGroupContent>
    <SidebarMenu>
      {#each group.items as item (item.to)}
        <NavEntry {item} />
      {/each}
    </SidebarMenu>
  </SidebarGroupContent>
</SidebarGroup>
