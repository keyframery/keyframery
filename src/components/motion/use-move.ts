"use client"

/* React's side of the Motion engine: runs a shared move (src/components/core/motion/moves.ts) on a
   part's element and keeps the caller's own ref working. */

import * as React from "react"

type Move = (element: HTMLElement) => (() => void) | void

export function useMove<T extends HTMLElement>(ref: React.Ref<T> | undefined, ...moves: Move[]): React.RefCallback<T> {
  const latest = React.useRef(moves)
  latest.current = moves
  return React.useCallback(
    (element: T | null) => {
      const refCleanup = typeof ref === "function" ? ref(element) : undefined
      if (ref && typeof ref !== "function") ref.current = element
      if (!element) return
      const cleanups = latest.current.map((move) => move(element))
      return () => {
        cleanups.forEach((cleanup) => cleanup?.())
        if (typeof refCleanup === "function") refCleanup()
        else if (typeof ref === "function") ref(null)
        else if (ref) ref.current = null
      }
    },
    [ref],
  )
}
