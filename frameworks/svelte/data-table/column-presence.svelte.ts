import { untrack } from "svelte"

/** Keep a disappearing column in place until its width has folded away. */
export function useColumnPresence<C extends { id: string }>(all: () => readonly C[], visible: () => readonly C[]) {
  let element: HTMLElement | undefined
  let leaving = $state.raw<string[]>([])
  let previous = untrack(() => visible().map((column) => column.id))

  $effect.pre(() => {
    const shown = visible().map((column) => column.id)
    const hidden = previous.filter((id) => !shown.includes(id))
    previous = shown
    const pending = untrack(() => [...new Set([...leaving, ...hidden].filter((id) => !shown.includes(id)))])
    leaving = pending
    if (!pending.length) return
    const speed = (element && parseFloat(getComputedStyle(element).getPropertyValue("--kf-speed"))) || 1
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = setTimeout(() => { leaving = [] }, reduced ? 0 : 260 * speed)
    return () => clearTimeout(timer)
  })

  return {
    attach: (node: HTMLElement) => { element = node },
    columns: () => all()
      .filter((column) => visible().some((shown) => shown.id === column.id) || leaving.includes(column.id))
      .map((column) => ({ column, leaving: leaving.includes(column.id) })),
  }
}
