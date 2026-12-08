/* The Motion engine's moves: MOTION.md's recipes written once on Motion's JavaScript API, shared
   by React, Vue and Svelte. Each move takes an element and returns a cleanup, so React calls it
   from an effect, Vue from onMounted and Svelte from {@attach}. Every value has a CSS twin in
   src/components/primitives: same durations, same curves (core/motion/spring.ts), same split
   between feedback (always) and flourish (scaled by --kf-flourish). */

import { animate, press as onPress } from "motion"

import { amount, readMotion, transition } from "./motion-tokens-core"

export type Cleanup = () => void

/** Marks a part as driven by the Motion engine, so its CSS motion classes stand down. */
export function engine(element: HTMLElement): Cleanup {
  element.dataset.kfEngine = "motion"
  return () => delete element.dataset.kfEngine
}

/* ---------------------------------------------------------------- Press */

/** Press: squeezes while held, springs back with the pop curve on release. Keyboard presses count. */
export function press(element: HTMLElement, options: { scale?: number; inMs?: number; outMs?: number } = {}): Cleanup {
  const { scale = 0.04, inMs = 150, outMs = 200 } = options
  const stop = onPress(element, () => {
    const tokens = readMotion(element)
    if (tokens.reduced || tokens.flourish === 0) return
    animate(element, { scale: 1 - amount(tokens, scale) }, transition(tokens, "spring", inMs))
    return () => {
      animate(element, { scale: 1 }, transition(readMotion(element), "pop", outMs))
    }
  })
  return () => {
    stop()
    element.style.scale = ""
  }
}

/* ---------------------------------------------------------------- Stretch */

type Edge = "top" | "right" | "bottom" | "left"
const EDGES: Edge[] = ["top", "right", "bottom", "left"]

/** Stretch: a marker that travels between items. UI SDK writes the target box as CSS variables
    (`--<prefix>-left` and so on) on the marker. Each edge is tracked twice: a fast track (260ms)
    and a slow one that starts 80ms later and runs 120ms longer. The inset is the smaller of the
    two, so the edge facing the travel leads and the other follows: the marker stretches across
    the gap and closes up. Lag and extra length are flourish, so in Subtle the marker simply slides. */
export function stretch(element: HTMLElement, options: { prefix: string; baseMs?: number; lagMs?: number; extraMs?: number }): Cleanup {
  const { prefix, baseMs = 260, lagMs = 80, extraMs = 120 } = options
  const fast: Record<Edge, number> = { top: 0, right: 0, bottom: 0, left: 0 }
  const slow: Record<Edge, number> = { ...fast }
  const running: { stop(): void }[] = []
  let placed = false

  /* The painted insets also go out as the CSS engine's --kf-la/--kf-lb… pairs, so anything styled
     against the marker's live position (the tabs' clipped copy of the labels) follows it. */
  const paint = () => {
    for (const edge of EDGES) {
      const px = `${Math.min(fast[edge], slow[edge])}px`
      element.style[edge] = px
      element.style.setProperty(`--kf-${edge[0]}a`, px)
      element.style.setProperty(`--kf-${edge[0]}b`, px)
    }
  }
  const target = () => {
    const style = getComputedStyle(element)
    return Object.fromEntries(EDGES.map((edge) => [edge, parseFloat(style.getPropertyValue(`--${prefix}-${edge}`)) || 0])) as Record<Edge, number>
  }
  let last = ""
  const update = () => {
    const next = target()
    /* Painting writes the style attribute too: only a new target from UI SDK starts a move. */
    const key = EDGES.map((edge) => next[edge].toFixed(2)).join()
    if (key === last) return
    last = key
    const tokens = readMotion(element)
    running.splice(0).forEach((a) => a.stop())
    if (!placed || tokens.reduced) {
      Object.assign(fast, next)
      Object.assign(slow, next)
      placed = next.left + next.right + next.top + next.bottom !== 0
      return paint()
    }
    for (const edge of EDGES) {
      if (fast[edge] === next[edge] && slow[edge] === next[edge]) continue
      running.push(animate(fast[edge], next[edge], { ...transition(tokens, "house", baseMs), onUpdate: (v) => ((fast[edge] = v), paint()) }))
      const slowMs = baseMs + extraMs * tokens.flourish
      running.push(
        animate(slow[edge], next[edge], {
          ...transition(tokens, "house", slowMs, { delayMs: lagMs * tokens.flourish }),
          onUpdate: (v) => ((slow[edge] = v), paint()),
        }),
      )
    }
  }

  update()
  const observer = new MutationObserver(update)
  observer.observe(element, { attributes: true, attributeFilter: ["style"] })
  const resize = new ResizeObserver(() => ((last = ""), update()))
  if (element.parentElement) resize.observe(element.parentElement)
  return () => {
    observer.disconnect()
    resize.disconnect()
    running.forEach((a) => a.stop())
    for (const edge of EDGES) {
      element.style[edge] = ""
      element.style.removeProperty(`--kf-${edge[0]}a`)
      element.style.removeProperty(`--kf-${edge[0]}b`)
    }
  }
}

/* ---------------------------------------------------------------- Direction */

const OFFSET: Record<string, [number, number]> = { right: [32, 0], left: [-32, 0], down: [0, 24], up: [0, -24] }

/** Direction: content that replaces content arrives from the side it was reached from, with a
    little blur, on the spring (460ms). The fade is feedback; travel and blur are flourish. */
export function directionIn(element: HTMLElement, options: { attribute?: string; baseMs?: number } = {}): Cleanup {
  const { attribute = "activationDirection", baseMs = 460 } = options
  const tokens = readMotion(element)
  const [x, y] = OFFSET[element.dataset[attribute] ?? ""] ?? [0, 0]
  const moves = !tokens.reduced
  const from = {
    opacity: 0,
    x: moves ? amount(tokens, x) : 0,
    y: moves ? amount(tokens, y) : 0,
    filter: `blur(${moves ? amount(tokens, 6) : 0}px)`,
  }
  const animation = animate(element, { opacity: [from.opacity, 1], x: [from.x, 0], y: [from.y, 0], filter: [from.filter, "blur(0px)"] }, transition(tokens, "spring", baseMs))
  return () => animation.stop()
}

/** The way out: a quick house fade (200ms), leaving toward the opposite side by 24px of flourish. */
export function directionOut(element: HTMLElement, options: { attribute?: string; baseMs?: number } = {}) {
  const { attribute = "activationDirection", baseMs = 200 } = options
  const tokens = readMotion(element)
  const [x, y] = OFFSET[element.dataset[attribute] ?? ""] ?? [0, 0]
  const moves = !tokens.reduced
  return animate(
    element,
    { opacity: 0, x: moves ? -amount(tokens, x * 0.75) : 0, y: moves ? -amount(tokens, y * 0.66) : 0, filter: `blur(${moves ? amount(tokens, 6) : 0}px)` },
    transition(tokens, "house", baseMs),
  )
}

/** Runs `onEnter` when the element first shows and `onLeave` the moment UI SDK marks it as
    leaving (data-ending-style), in the same task, so UI SDK waits for the animation to finish. */
export function presence(element: HTMLElement, moves: { onEnter?: (el: HTMLElement) => Cleanup; onLeave?: (el: HTMLElement) => unknown }): Cleanup {
  let stopEnter = element.hasAttribute("hidden") ? undefined : moves.onEnter?.(element)
  const observer = new MutationObserver(() => {
    if (element.hasAttribute("data-ending-style")) moves.onLeave?.(element)
    else if (!element.hasAttribute("hidden") && !stopEnter) stopEnter = moves.onEnter?.(element)
    else if (element.hasAttribute("hidden")) (stopEnter?.(), (stopEnter = undefined))
  })
  observer.observe(element, { attributes: true, attributeFilter: ["data-ending-style", "hidden"] })
  return () => {
    observer.disconnect()
    stopEnter?.()
  }
}
