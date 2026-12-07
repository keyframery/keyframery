import { getContext, onMount, setContext } from "svelte"

export const askSafeBottom = "env(safe-area-inset-bottom, 0px)"
export const askSafeRight = "env(safe-area-inset-right, 0px)"

type Viewport = { left: number; top: number; width: number; height: number }
const viewportKey = Symbol("frontdesk-viewport")

/** Visible bounds in the layout coordinates used by fixed-position elements. */
export function provideAskViewport() {
  const viewport = $state<Viewport>({ left: 0, top: 0, width: 0, height: 0 })
  setContext(viewportKey, viewport)
  onMount(() => {
    const visual = window.visualViewport
    const read = () => {
      viewport.left = visual?.offsetLeft ?? 0
      viewport.top = visual?.offsetTop ?? 0
      viewport.width = visual?.width ?? window.innerWidth
      viewport.height = visual?.height ?? window.innerHeight
    }
    read()
    visual?.addEventListener("resize", read)
    visual?.addEventListener("scroll", read)
    window.addEventListener("resize", read)
    return () => {
      visual?.removeEventListener("resize", read)
      visual?.removeEventListener("scroll", read)
      window.removeEventListener("resize", read)
    }
  })
}

export function useAskViewport() {
  return getContext<Viewport>(viewportKey)
}
