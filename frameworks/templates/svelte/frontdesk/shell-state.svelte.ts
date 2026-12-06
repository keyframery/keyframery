/* The command menu, appearance drawer, shortcuts dialog and sign-out confirmation share their open state. */
import { getContext, setContext } from "svelte"

type Panel = "command" | "appearance" | "shortcuts" | "signOut"
type ShellState = {
  readonly open: Readonly<Record<Panel, boolean>>
  setOpen: (panel: Panel, open: boolean) => void
  readonly replay: number
  replayPage: () => void
}

const shellKey = Symbol("frontdesk-shell")

export function provideShellState(): ShellState {
  const open = $state<Record<Panel, boolean>>({ command: false, appearance: false, shortcuts: false, signOut: false })
  let replay = $state(0)
  return setContext<ShellState>(shellKey, {
    open,
    setOpen: (panel, next) => { open[panel] = next },
    get replay() { return replay },
    replayPage: () => { replay += 1 },
  })
}

export function useShellState(): ShellState {
  const state = getContext<ShellState>(shellKey)
  if (!state) throw new Error("useShellState must be used inside the Frontdesk shell.")
  return state
}
