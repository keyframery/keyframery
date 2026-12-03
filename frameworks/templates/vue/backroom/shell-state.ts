/* Shared shell panels and the page's motion replay key. */
import { inject, provide, reactive, type InjectionKey } from "vue"

type Panel = "command" | "appearance" | "shortcuts" | "signOut"

type ShellState = {
  open: Record<Panel, boolean>
  setOpen: (panel: Panel, open: boolean) => void
  /** Bumps when the page should play its arrival again. */
  replay: number
  replayPage: () => void
}

const shellKey: InjectionKey<ShellState> = Symbol("Backroom shell")

export function provideShellState() {
  const shell: ShellState = reactive({
    open: { command: false, appearance: false, shortcuts: false, signOut: false },
    setOpen: (panel: Panel, open: boolean) => {
      shell.open[panel] = open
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
  if (!shell) throw new Error("useShellState must be used inside the Backroom shell.")
  return shell
}
