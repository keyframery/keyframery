<script lang="ts">
  import { ChevronsUpDown } from "@lucide/svelte"
  import { useShortcut } from "@ui-sdk/svelte/shortcuts"

  import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { SidebarLabel, SidebarMenuButton } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import { workspaces } from "./data"
  import { icon } from "./kit"
  import { useStore, workspaceOf } from "./store.svelte"
  import WorkspaceMark from "./workspace-mark.svelte"
  import WorkspaceShortcut from "./workspace-shortcut.svelte"

  const store = useStore()
  let current = $derived(workspaceOf(store.state))
  for (const workspace of workspaces) {
    useShortcut(workspace.shortcut, () => store.actions.switchWorkspace(workspace.id))
  }
</script>

<Menu>
  <MenuTrigger aria-label={`Store: ${current.name}. Switch store`}>
    {#snippet render({ props })}
      <SidebarMenuButton {...props} class={cn("h-12 gap-2.5 px-2 data-open:bg-foreground/[0.05] group-data-collapsed/sidebar:px-[3px]", typeof props.class === "string" && props.class)}>
        <WorkspaceMark id={current.id} />
        <SidebarLabel class="flex min-w-0 flex-col gap-1 text-start">
          <span class="truncate text-[13px] leading-none font-semibold text-foreground">{current.name}</span>
          <span class="truncate text-[11.5px] leading-none font-normal text-muted-foreground">{current.plan}</span>
        </SidebarLabel>
        <ChevronsUpDown {...icon} class="ms-auto shrink-0 text-muted-foreground transition-opacity group-data-collapsed/sidebar:opacity-0" />
      </SidebarMenuButton>
    {/snippet}
  </MenuTrigger>
  <MenuContent align="start" class="w-64">
    <MenuGroup>
      <MenuGroupLabel>Stores</MenuGroupLabel>
      <MenuRadioGroup value={current.id} onValueChange={(id) => store.actions.switchWorkspace(id as string)}>
        {#each workspaces as workspace (workspace.id)}
          <MenuRadioItem value={workspace.id} label={workspace.name} class="h-11 gap-2.5">
            <WorkspaceMark id={workspace.id} size="sm" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="truncate leading-none">{workspace.name}</span>
              <span class="truncate text-[11.5px] leading-none text-muted-foreground">{workspace.plan}</span>
            </span>
            <WorkspaceShortcut keys={workspace.shortcut} />
          </MenuRadioItem>
        {/each}
      </MenuRadioGroup>
    </MenuGroup>
  </MenuContent>
</Menu>
