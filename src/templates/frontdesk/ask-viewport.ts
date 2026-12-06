"use client"

import { useSyncExternalStore } from "react"

export const askSafeBottom = "env(safe-area-inset-bottom, 0px)"
export const askSafeRight = "env(safe-area-inset-right, 0px)"

function subscribe(listener: () => void) {
  const view = window.visualViewport
  view?.addEventListener("resize", listener)
  view?.addEventListener("scroll", listener)
  window.addEventListener("resize", listener)
  return () => {
    view?.removeEventListener("resize", listener)
    view?.removeEventListener("scroll", listener)
    window.removeEventListener("resize", listener)
  }
}

function snapshot() {
  const view = window.visualViewport
  return [view?.offsetLeft ?? 0, view?.offsetTop ?? 0, view?.width ?? window.innerWidth, view?.height ?? window.innerHeight].join(",")
}

/** The visible bounds, in the layout coordinates used by fixed-position elements. */
export function useAskViewport() {
  const [left, top, width, height] = useSyncExternalStore(subscribe, snapshot, () => "0,0,0,0").split(",").map(Number)
  return { left, top, width, height }
}
