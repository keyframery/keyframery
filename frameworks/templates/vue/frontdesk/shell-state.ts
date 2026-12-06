/* What the shell has open: the command menu, the appearance drawer, the shortcuts dialog and the
   sign-out confirmation. Several places open the same thing (the header, the profile menu, the
   command menu, a keyboard shortcut), so it lives here rather than in each trigger. */
import { inject, provide, reactive, type InjectionKey } from "vue"

type Panel = "command" | "appearance" | "shortcuts" | "signOut"

type ShellState = {
  open: Record<Panel, boolean>
  setOpen: (panel: Panel, open: boolean) => void
  /** Bumps when the page should play its arrival again (after the motion style or speed changed). */
  replay: number
  replayPage: () => void
}

const shellKey: InjectionKey<ShellState> = Symbol("frontdesk-shell")

export function provideShellState() {
  const shell: ShellState = reactive({
    open: { command: false, appearance: false, shortcuts: false, signOut: false },
    setOpen: (panel: Panel, open: boolean) => {
      if (shell.open[panel] !== open) shell.open[panel] = open
    },
    replay: 0,
    replayPage: () => {
      shell.replay += 1
    },
  })
  provide(shellKey, shell)
  return shell
}

export function useShellState() {
  const shell = inject(shellKey)
  if (!shell) throw new Error("useShellState must be used inside the Frontdesk shell.")
  return shell
}
