import { inject, onMounted, onScopeDispose, provide, shallowRef, type InjectionKey, type ShallowRef } from "vue"

export const askSafeBottom = "env(safe-area-inset-bottom, 0px)"
export const askSafeRight = "env(safe-area-inset-right, 0px)"

type Viewport = { left: number; top: number; width: number; height: number }
const key: InjectionKey<Readonly<ShallowRef<Viewport>>> = Symbol("frontdesk-ask-viewport")

/** The visible bounds in the layout coordinates used by fixed-position elements. */
export function provideAskViewport() {
  const viewport = shallowRef<Viewport>({ left: 0, top: 0, width: 0, height: 0 })
  let view: VisualViewport | null
  const measure = () => {
    viewport.value = {
      left: view?.offsetLeft ?? 0, top: view?.offsetTop ?? 0,
      width: view?.width ?? window.innerWidth, height: view?.height ?? window.innerHeight,
    }
  }
  onMounted(() => {
    view = window.visualViewport
    measure()
    view?.addEventListener("resize", measure)
    view?.addEventListener("scroll", measure)
    window.addEventListener("resize", measure)
  })
  onScopeDispose(() => {
    view?.removeEventListener("resize", measure)
    view?.removeEventListener("scroll", measure)
    if (typeof window !== "undefined") window.removeEventListener("resize", measure)
  })
  provide(key, viewport)
}

export function useAskViewport() {
  return inject(key)!
}
