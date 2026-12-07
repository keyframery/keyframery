<script lang="ts">
  import { useShortcut } from "@ui-sdk/svelte/shortcuts"

  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { KbdCombo } from "$lib/components/keyframery/kbd"

  import { useT } from "./i18n"
  import { useShellState } from "./shell-state.svelte"

  const shortcuts = [
    { keys: ["mod", "k"], label: "Search and commands" },
    { keys: ["mod", "b"], label: "Toggle the sidebar" },
    { keys: ["shift", "?"], label: "Show keyboard shortcuts" },
    { keys: ["esc"], label: "Close a menu, dialog or panel" },
  ] as const

  const shell = useShellState()
  const t = useT()
  useShortcut("shift+?", () => shell.setOpen("shortcuts", true))
</script>

<Dialog open={shell.open.shortcuts} onOpenChange={(next) => shell.setOpen("shortcuts", next)}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:420px]">
    <DialogHeader>
      <DialogTitle>{t("Keyboard shortcuts")}</DialogTitle>
      <DialogDescription>{t("These shortcuts work across Frontdesk.")}</DialogDescription>
    </DialogHeader>
    <DialogClose variant="icon" aria-label={t("Close")} />
    <ul class="mt-4 flex flex-col divide-y divide-border">
      {#each shortcuts as shortcut (shortcut.label)}
        <li class="flex items-center justify-between gap-4 py-2.5 text-[13px]">
          <span>{t(shortcut.label)}</span>
          <KbdCombo keys={[...shortcut.keys]} />
        </li>
      {/each}
    </ul>
  </DialogContent>
</Dialog>
