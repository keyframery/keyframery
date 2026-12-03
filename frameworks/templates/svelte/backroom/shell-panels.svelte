<script lang="ts">
  import { useShortcut } from "@ui-sdk/svelte/shortcuts"

  import { useSidebar } from "$lib/components/keyframery/sidebar"

  import { AgentConfirm, ShortcutsDialog, SignOutDialog } from "./account"
  import { AppearanceDrawer } from "./appearance"
  import { CommandMenu } from "./command-menu"
  import { useShellState } from "./shell-state.svelte"

  const shell = useShellState()
  const { toggle } = useSidebar()
  useShortcut("mod+b", toggle)
  useShortcut("mod+k", () => shell.setOpen("command", !shell.open.command))
</script>

<CommandMenu onToggleSidebar={toggle} />
<AppearanceDrawer open={shell.open.appearance} onOpenChange={(next) => shell.setOpen("appearance", next)} />
<ShortcutsDialog />
<SignOutDialog />
<AgentConfirm />
