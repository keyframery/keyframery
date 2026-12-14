import type { Instrument, PlayedNote } from "./core"
import { CY, fretX, K, NUT, PIN_X, SADDLE, stringY, type Body } from "./geometry"

type Finish = "spruce" | "cedar" | "burst" | "black"
export const FINISH: Record<Instrument, Finish> = {
  "acoustic-steel": "spruce",
  "acoustic-nylon": "cedar",
  "electric-clean": "burst",
  "electric-jazz": "burst",
  "electric-crunch": "burst",
  "electric-lead": "black",
}
export const BODY: Record<Finish, Body> = { spruce: "acoustic", cedar: "classical", burst: "electric", black: "electric" }

/** String gauges in mm, high E first, and how each set looks. */
type Set = { gauge: number[]; wound: number; plain: string; windA: string; windB: string; shine: number }
export const SETS: Record<Body, Set> = {
  acoustic: { gauge: [0.3, 0.41, 0.61, 0.81, 1.07, 1.35], wound: 3, plain: "#e9eae6", windA: "#d9b27a", windB: "#8a6236", shine: 0.6 },
  classical: { gauge: [0.71, 0.82, 1.03, 0.75, 0.89, 1.1], wound: 4, plain: "#efe8da", windA: "#e4e4e0", windB: "#8c8c88", shine: 0.35 },
  electric: { gauge: [0.25, 0.33, 0.43, 0.66, 0.91, 1.17], wound: 4, plain: "#eeefec", windA: "#e2e3e0", windB: "#7e7f7c", shine: 0.6 },
}
/** Where each string ends behind the saddle: a bridge pin, the tie block, the tailpiece. */
export const TAIL: Record<Body, number> = { acoustic: PIN_X, classical: 668, electric: 690 }
/** How high the strings sit (mm) over the fretboard and over the top: how far their shadows fall. */
export const LIFT = { board: 2.2, top: 9 }
export const SHADOW = 0.9 // shadow drop per mm of height, for the key light's angle

export const BUTTON = 28 * K
export const sw = (mm: number) => Math.max(0.75, mm * K * 1.25)

type Ring = { t0: number; amp: number; x1: number; tau: number }

/** Where the pick waits: below the strings, off the treble side. */
export const PICK_REST = 78

/** One motion model for both renderers. The vibrating strings never trigger a UI render. */
export function followNotes(
  subscribe: (listener: (note: PlayedNote) => void) => () => void,
  lenses: (SVGPathElement | null)[],
  pick: SVGGElement | null,
  pickX: () => number,
) {
  const rings: (Ring | null)[] = Array(6).fill(null)
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  let frame = 0
  let pickRest: ReturnType<typeof setTimeout> | undefined

  const draw = () => {
    const now = performance.now()
    let alive = false
    rings.forEach((ring, i) => {
      const path = lenses[i]
      if (!path) return
      if (!ring) { path.setAttribute("d", ""); return }
      const age = now - ring.t0
      const a = ring.amp * Math.exp(-age / ring.tau) * (reduced ? 0.4 : 0.86 + 0.14 * Math.sin(age * 0.09 + i))
      if (a < 0.05) { rings[i] = null; path.setAttribute("d", ""); return }
      alive = true
      const s = i + 1
      const x1 = ring.x1
      const x2 = SADDLE
      const xm = (x1 + x2) / 2
      const y1 = stringY(s, x1)
      const y2 = stringY(s, x2)
      const ym = (y1 + y2) / 2
      const h = a * (1.6 + (6 - s) * 0.35) * 2
      path.setAttribute("d", `M${x1},${y1} Q${xm},${ym - h} ${x2},${y2} Q${xm},${ym + h} ${x1},${y1}Z`)
    })
    frame = alive ? requestAnimationFrame(draw) : 0
  }

  const unsubscribe = subscribe((note: PlayedNote) => {
    const index = note.string - 1
    const x1 = note.technique === "harmonic" ? NUT : note.fret > 0 ? fretX(note.fret) : NUT
    const tau = note.technique === "dead" ? 70 : note.technique === "palm-mute" ? 160 : note.technique === "let-ring" || note.technique === "harmonic" ? 1700 : 1100
    rings[index] = { t0: performance.now(), amp: Math.min(1.1, note.velocity + 0.2), x1, tau }
    if (!frame) frame = requestAnimationFrame(draw)
    const g = pick
    if (g) {
      g.style.transitionDuration = "38ms"
      g.style.transform = `translate(0px, ${stringY(note.string, pickX()) - CY}px)`
      if (pickRest) clearTimeout(pickRest)
      pickRest = setTimeout(() => {
        g.style.transitionDuration = "420ms"
        g.style.transform = `translate(0px, ${PICK_REST}px)`
      }, 520)
    }
  })
  return () => {
    unsubscribe()
    cancelAnimationFrame(frame)
    clearTimeout(pickRest)
  }
}
