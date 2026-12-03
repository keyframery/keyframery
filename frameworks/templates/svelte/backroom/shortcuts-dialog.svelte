<script lang="ts">
  import { useShortcut } from "@ui-sdk/svelte/shortcuts"

  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { KbdCombo } from "$lib/components/keyframery/kbd"

  import { useShellState } from "./shell-state.svelte"

  const SHORTCUTS: { keys: string[]; label: string }[] = [
    { keys: ["mod", "k"], label: "Search and commands" },
    { keys: ["mod", "b"], label: "Show or hide the sidebar" },
    { keys: ["mod", "1"], label: "Switch to Tideline Prints" },
    { keys: ["mod", "2"], label: "Switch to Tideline Wholesale" },
    { keys: ["mod", "3"], label: "Switch to the sandbox" },
    { keys: ["shift", "?"], label: "This list" },
    { keys: ["esc"], label: "Close a menu, dialog or panel" },
  ]

  const shell = useShellState()
  useShortcut("shift+?", () => shell.setOpen("shortcuts", true))
</script>

<Dialog open={shell.open.shortcuts} onOpenChange={(next) => shell.setOpen("shortcuts", next)}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:420px]">
    <DialogHeader>
      <DialogTitle>Keyboard shortcuts</DialogTitle>
      <DialogDescription>They work anywhere in Backroom.</DialogDescription>
    </DialogHeader>
    <DialogClose variant="icon" />
    <ul class="mt-4 flex flex-col divide-y divide-border">
      {#each SHORTCUTS as shortcut (shortcut.label)}
        <li class="flex items-center justify-between gap-4 py-2.5 text-[13px]">
          <span>{shortcut.label}</span>
          <KbdCombo keys={shortcut.keys} />
        </li>
      {/each}
    </ul>
  </DialogContent>
</Dialog>
