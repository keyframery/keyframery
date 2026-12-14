import { onCleanup } from "solid-js"
import type { Cleanup } from "../../../src/components/core/motion/moves"

type Move = (element: HTMLElement) => Cleanup | void

/** Register teardown in the component scope. Solid runs ref callbacks outside that scope. */
export function moveRef(moves: Move[], forward?: unknown) {
  let cleanups: (Cleanup | void)[] = []
  const release = () => cleanups.splice(0).forEach(cleanup => cleanup?.())
  onCleanup(release)
  return (element: Element) => {
    release()
    for (const ref of [forward].flat(Infinity)) if (typeof ref === "function") ref(element)
    if (element instanceof HTMLElement) cleanups = moves.map(move => move(element))
  }
}
