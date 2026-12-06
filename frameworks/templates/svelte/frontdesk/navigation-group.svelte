<script lang="ts">
  import { untrack } from "svelte"

  import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu } from "$lib/components/keyframery/sidebar"

  import { useT } from "./i18n"
  import NavEntry from "./nav-entry.svelte"
  import type { NavGroup } from "./routes"

  let { group, active }: { group: NavGroup; active: boolean } = $props()
  const t = useT()
  let open = $state(untrack(() => active || group.label === "Dashboards" || group.label === "Apps"))
  $effect(() => { if (active) open = true })
</script>

<SidebarGroup collapsible {open} onOpenChange={(next) => (open = next)}>
  <SidebarGroupLabel>{t(group.label)}</SidebarGroupLabel>
  <SidebarGroupContent>
    <SidebarMenu>
      {#each group.items as item (item.to)}
        <NavEntry {item} />
      {/each}
    </SidebarMenu>
  </SidebarGroupContent>
</SidebarGroup>
