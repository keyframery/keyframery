/* The Motion engine's moves: MOTION.md's recipes written once on Motion's JavaScript API, shared
   by React, Vue and Svelte. Each move takes an element and returns a cleanup, so React calls it
   from an effect, Vue from onMounted and Svelte from {@attach}. Every value has a CSS twin in
   src/components/primitives: same durations, same curves (core/motion/spring.ts), same split
   between feedback (always) and flourish (scaled by --kf-flourish). */

import { animate, press as onPress } from "motion"

import { amount, type MotionTokens, readMotion, transition } from "./motion-tokens-core"

export type Cleanup = () => void

/** Marks a part as driven by the Motion engine, so its CSS motion classes stand down. */
export function engine(element: HTMLElement): Cleanup {
  element.dataset.kfEngine = "motion"
  return () => delete element.dataset.kfEngine
}

/** UI SDK keeps a leaving element until the animations the browser lists on it have finished.
    Motion runs some values (height, a spring's tail) on its own clock, which the browser doesn't
    list, so an exit also holds a placeholder animation that finishes the moment Motion's does. */
export function held<T extends { then: (onResolve: () => void) => unknown }>(element: HTMLElement, animation: T): T {
  if (typeof element.animate !== "function") return animation
  const hold = element.animate([], { duration: 60_000 })
  const release = () => hold.playState !== "finished" && hold.finish()
  animation.then(release)
  setTimeout(release, 5_000)
  return animation
}

/* The height a panel opens to: the one UI SDK measured (--accordion-panel-height and the like) when
   it set one, else the content's own. */
function panelHeight(element: HTMLElement) {
  for (const name of Array.from(element.style)) if (/^--[\w-]+-panel-height$/.test(name)) return parseFloat(element.style.getPropertyValue(name)) || element.scrollHeight
  return element.scrollHeight
}

/* ---------------------------------------------------------------- Press */

/** Press: squeezes while held, springs back with the pop curve on release. Keyboard presses count. */
export function press(element: HTMLElement, options: { scale?: number; inMs?: number; outMs?: number } = {}): Cleanup {
  const { scale = 0.04, inMs = 150, outMs = 200 } = options
  const stop = onPress(element, () => {
    if (element.matches(':disabled, [readonly], [data-disabled], [data-readonly], [aria-disabled="true"], [aria-readonly="true"]')) return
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

/* ---------------------------------------------------------------- Nested */

/** Nested: a dialog steps back while another opens over it (UI SDK sets `data-nested-open` on it), and
    comes forward again when that one closes. The same spring as its own entrance. */
export function nested(element: HTMLElement, state: { scale?: number; opacity?: number } = {}): Cleanup {
  const { scale = 0.95, opacity = 0.7 } = state
  let back = element.hasAttribute("data-nested-open")
  const observer = new MutationObserver(() => {
    const now = element.hasAttribute("data-nested-open")
    if (now === back) return
    back = now
    const tokens = readMotion(element)
    const to = now ? { scale, opacity } : { scale: 1, opacity: 1 }
    if (tokens.reduced) Object.assign(element.style, { scale: String(to.scale), opacity: String(to.opacity) })
    else animate(element, to, transition(tokens, "spring", 420))
  })
  observer.observe(element, { attributes: true, attributeFilter: ["data-nested-open"] })
  return () => observer.disconnect()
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
  if (tokens.reduced) return () => {}
  const [x, y] = OFFSET[element.dataset[attribute] ?? ""] ?? [0, 0]
  const from = {
    opacity: 0,
    x: amount(tokens, x),
    y: amount(tokens, y),
    filter: `blur(${amount(tokens, 6)}px)`,
  }
  const animation = animate(element, { opacity: [from.opacity, 1], x: [from.x, 0], y: [from.y, 0], filter: [from.filter, "blur(0px)"] }, transition(tokens, "spring", baseMs))
  return () => animation.stop()
}

/** The way out: a quick house fade (200ms), leaving toward the opposite side by 24px of flourish. */
export function directionOut(element: HTMLElement, options: { attribute?: string; baseMs?: number } = {}) {
  const { attribute = "activationDirection", baseMs = 200 } = options
  const tokens = readMotion(element)
  if (tokens.reduced) return
  const [x, y] = OFFSET[element.dataset[attribute] ?? ""] ?? [0, 0]
  return held(
    element,
    animate(
      element,
      { opacity: 0, x: -amount(tokens, x * 0.75), y: -amount(tokens, y * 0.66), filter: `blur(${amount(tokens, 6)}px)` },
      transition(tokens, "house", baseMs),
    ),
  )
}

/** Runs `onEnter` when the element shows and `onLeave` the moment UI SDK marks it as leaving
    (data-ending-style). Reopened while still leaving, it runs `onEnter` again from wherever the exit
    had got to.

    The leave has to start in the very call that sets data-ending-style: UI SDK asks
    `getAnimations()` right after it, and removes the element at once if nothing is running. A
    MutationObserver only answers after that, so the element's own setAttribute is wrapped to start
    the exit synchronously; the observer stays for every other change. */
export function presence(element: HTMLElement, moves: { onEnter?: (el: HTMLElement) => Cleanup | void; onLeave?: (el: HTMLElement) => unknown }): Cleanup {
  let stopEnter: Cleanup | void | undefined
  let entered = false
  let leaving = false
  const enter = () => {
    stopEnter?.()
    entered = true
    leaving = false
    stopEnter = moves.onEnter?.(element)
  }
  const sync = () => {
    const ending = element.hasAttribute("data-ending-style")
    const hidden = element.hasAttribute("hidden")
    if (ending && !leaving) {
      leaving = true
      moves.onLeave?.(element)
    } else if (hidden) {
      stopEnter?.()
      stopEnter = undefined
      entered = leaving = false
    } else if (!ending && (leaving || !entered)) enter()
  }
  /* Shown on its first render: animate only when UI SDK marks the open (data-starting-style), as
     the CSS twin does. A part that is simply open when the page draws (a default-open accordion)
     stays still, so nothing grows under the reader or changes size while a layout measures it. */
  if (!element.hasAttribute("hidden")) {
    if (element.hasAttribute("data-starting-style")) enter()
    else entered = true
  }
  const own = Object.prototype.hasOwnProperty.call(element, "setAttribute")
  const native = element.setAttribute
  element.setAttribute = function setAttribute(name: string, value: string) {
    /* Svelte may attach before UI SDK marks a newly opened popup. Only the first write starts it. */
    const starting = name === "data-starting-style" && !element.hasAttribute(name)
    native.call(this, name, value)
    if (starting && !element.hasAttribute("hidden") && !element.hasAttribute("data-ending-style")) enter()
    if (name === "data-ending-style") sync()
  }
  const observer = new MutationObserver(sync)
  observer.observe(element, { attributes: true, attributeFilter: ["data-ending-style", "hidden"] })
  return () => {
    observer.disconnect()
    if (own) element.setAttribute = native
    else delete (element as { setAttribute?: unknown }).setAttribute
    stopEnter?.()
  }
}

/** Runs several moves as one, with one cleanup. */
export function together(...cleanups: (Cleanup | void | undefined)[]): Cleanup {
  return () => cleanups.forEach((cleanup) => cleanup?.())
}

/* ---------------------------------------------------------------- Unfold */

/* 8px toward the trigger: a popup below its trigger starts 8px higher, and so on. */
const NUDGE: Record<string, [number, number]> = { bottom: [0, -8], top: [0, 8], left: [8, 0], right: [-8, 0] }

type UnfoldOptions = { scale?: number; flourishScale?: number; nudge?: number; blur?: number; inMs?: number; ease?: "spring" | "pop"; outMs?: number; outScale?: number; outBlur?: number }

/** Unfold (anything that pops up): grows out of its trigger from 0.86, 8px closer to it, out of a
    6px blur, on the spring (380ms). The fade, the 8px and 0.95 are feedback; the grow beyond 0.95
    and the blur are flourish. A popup shown as a sheet (data-presentation=sheet) only fades. */
export function unfoldIn(element: HTMLElement, options: UnfoldOptions = {}): Cleanup {
  const { scale = 0.95, flourishScale = 0.09, nudge = 8, blur = 6, inMs = 380, ease = "spring" } = options
  const tokens = readMotion(element)
  if (tokens.reduced) return () => {}
  const sheet = element.dataset.presentation === "sheet"
  const [nx, ny] = sheet ? [0, 0] : (NUDGE[element.dataset.side ?? ""] ?? [0, 0]).map((v) => (v / 8) * nudge)
  const from = sheet ? 1 : scale - amount(tokens, flourishScale)
  const animation = animate(
    element,
    { opacity: [0, 1], scale: [from, 1], x: [nx, 0], y: [ny, 0], filter: [`blur(${sheet ? 0 : amount(tokens, blur)}px)`, "blur(0px)"] },
    transition(tokens, ease, inMs),
  )
  return () => animation.stop()
}

/** The way out: 150ms on the house curve, shrinking only to 0.96. */
export function unfoldOut(element: HTMLElement, options: UnfoldOptions = {}) {
  const { outMs = 150, outScale = 0.96, outBlur = 2 } = options
  const tokens = readMotion(element)
  if (tokens.reduced) return
  const sheet = element.dataset.presentation === "sheet"
  return held(
    element,
    animate(
    element,
    { opacity: 0, scale: sheet ? 1 : outScale, filter: `blur(${sheet ? 0 : amount(tokens, outBlur)}px)` },
    transition(tokens, "house", outMs),
    ),
  )
}

/* ---------------------------------------------------------------- Fade */

/** Fade: things that only appear (backdrops, overlays): opacity, on the house curve. */
export function fadeIn(element: HTMLElement, options: { ms?: number; blur?: number } = {}): Cleanup {
  const { ms = 200, blur = 0 } = options
  const tokens = readMotion(element)
  if (tokens.reduced) return () => {}
  const keyframes: Record<string, unknown> = { opacity: [0, 1] }
  if (blur) keyframes.backdropFilter = [`blur(0px)`, `blur(${amount(tokens, blur)}px)`]
  const animation = animate(element, keyframes, transition(tokens, "house", ms))
  return () => animation.stop()
}

export function fadeOut(element: HTMLElement, options: { ms?: number } = {}) {
  const { ms = 150 } = options
  const tokens = readMotion(element)
  if (tokens.reduced) return
  return held(element, animate(element, { opacity: 0 }, transition(tokens, "house", ms)))
}

/* ---------------------------------------------------------------- Cascade */

const CASCADE_SKIP = '[data-slot$="-close"], [data-slot$="-arrow"], style, template'

/** Cascade (rows inside something that just opened): each child rises 8px out of a 4px blur, 40ms
    after the one before it (the first after a 40ms lead-in, so it is seen), on the spring (420ms).
    All flourish: at 0 the rows are simply there. `select` picks the rows (default: the children). */
export type CascadeOptions = { select?: string; skip?: string; ms?: number; stepMs?: number; leadMs?: number; rise?: number; blur?: number }

export function cascadeIn(element: HTMLElement, options: CascadeOptions = {}): Cleanup {
  const { select, skip, ms = 420, stepMs = 40, leadMs = 40, rise = 8, blur = 4 } = options
  const tokens = readMotion(element)
  if (tokens.reduced || tokens.flourish === 0) return () => {}
  const rows = (select ? [...element.querySelectorAll<HTMLElement>(select)] : ([...element.children] as HTMLElement[])).filter(
    (row) => row instanceof HTMLElement && !row.matches(CASCADE_SKIP) && !(skip && row.matches(skip)),
  )
  const running = rows.map((row, i) => {
    row.style.opacity = "0"
    return animate(
      row,
      { opacity: [0, 1], y: [rise, 0], filter: [`blur(${blur}px)`, "blur(0px)"] },
      transition(tokens, "spring", ms, { flourish: true, delayMs: leadMs + Math.min(i, 9) * stepMs }),
    )
  })
  return () => running.forEach((a) => a.stop())
}

/* ---------------------------------------------------------------- Height */

/** Height (accordion, collapsible): the panel opens from 0 to its height on the house curve
    (380ms), then lets go of the height so it can grow with its content. */
export function heightIn(element: HTMLElement, options: { ms?: number } = {}): Cleanup {
  const { ms = 380 } = options
  const tokens = readMotion(element)
  if (tokens.reduced) return () => {}
  const to = panelHeight(element)
  const animation = animate(element, { height: [0, to] }, transition(tokens, "house", ms))
  animation.then(() => (element.style.height = ""))
  return () => {
    animation.stop()
    element.style.height = ""
  }
}

export function heightOut(element: HTMLElement, options: { ms?: number } = {}) {
  const { ms = 380 } = options
  const tokens = readMotion(element)
  if (tokens.reduced) return
  return held(element, animate(element, { height: [element.offsetHeight, 0] }, transition(tokens, "house", ms)))
}

/* ---------------------------------------------------------------- Appear */

/** A value as the CSS twin writes it: base + coefficient × flourish (calc(8px+16px*var(--kf-flourish))). */
export type Amount = [base: number, perFlourish: number]

/** Where an element starts when it appears, or ends when it leaves: what its CSS twin puts under
    data-starting-style / data-ending-style. Read from the CSS primitive by scripts/motion/motionize.mjs. */
export type AppearState = {
  opacity?: number
  scale?: Amount
  x?: Amount
  y?: Amount
  blur?: Amount
  backdropBlur?: Amount
  /* Pixels toward the trigger, by data-side (popups): bottom starts higher, and so on. */
  side?: number
  /* From (or to) no height: the panel opens to its content's height, then lets go of it. */
  height?: boolean
}

export type AppearSpec = {
  ms?: number
  ease?: "house" | "spring" | "pop"
  from?: AppearState
  out?: AppearState & { ms?: number; ease?: "house" | "spring" | "pop" }
  /* The element's resting backdrop blur, when it has one (dialog backdrops). */
  restBackdropBlur?: number
  /* Shown instantly (data-instant: a tooltip moving between triggers): no animation. */
  instant?: boolean
}

const value = (tokens: MotionTokens, a: Amount | undefined) => (a ? a[0] + a[1] * tokens.flourish : undefined)

function keyframesFor(element: HTMLElement, tokens: MotionTokens, state: AppearState) {
  const sheet = element.dataset.presentation === "sheet"
  const out: Record<string, number | string> = {}
  if (state.opacity !== undefined) out.opacity = state.opacity
  if (!sheet) {
    const scale = value(tokens, state.scale)
    if (scale !== undefined) out.scale = scale
    let x = value(tokens, state.x) ?? 0
    let y = value(tokens, state.y) ?? 0
    if (state.side) {
      const [nx, ny] = NUDGE[element.dataset.side ?? ""] ?? [0, 0]
      x += (nx / 8) * state.side
      y += (ny / 8) * state.side
    }
    if (state.x || state.side) out.x = x
    if (state.y || state.side) out.y = y
    const blur = value(tokens, state.blur)
    if (blur !== undefined) out.filter = `blur(${blur}px)`
  }
  const backdrop = value(tokens, state.backdropBlur)
  if (backdrop !== undefined) out.backdropFilter = `blur(${backdrop}px)`
  return out
}

const REST: Record<string, number | string> = { opacity: 1, scale: 1, x: 0, y: 0, filter: "blur(0px)" }

/** Appear: an element comes in from its starting state, as its CSS twin's data-starting-style. */
export function appearIn(element: HTMLElement, spec: AppearSpec): Cleanup {
  const tokens = readMotion(element)
  if (tokens.reduced || !spec.from || (spec.instant && element.hasAttribute("data-instant"))) return () => {}
  const from = keyframesFor(element, tokens, spec.from)
  const keyframes: Record<string, [number | string, number | string]> = {}
  for (const [key, start] of Object.entries(from))
    keyframes[key] = [start, key === "backdropFilter" ? `blur(${spec.restBackdropBlur ?? 0}px)` : REST[key]]
  const options = transition(tokens, spec.ease ?? "house", spec.ms ?? 200)
  const animations = Object.keys(keyframes).length ? [animate(element, keyframes, options)] : []
  if (spec.from.height) {
    /* Reopened while closing: grow from where the close had got to. */
    const start = element.style.height ? element.offsetHeight : 0
    element.style.overflow = ""
    const height = animate(element, { height: [start, panelHeight(element)] }, transition(tokens, "house", spec.ms ?? 380))
    height.then(() => (element.style.height = ""))
    animations.push(height)
  }
  return () => {
    animations.forEach((a) => a.stop())
    if (spec.from?.height) element.style.height = ""
  }
}

/** And leaves toward its ending state, as data-ending-style. */
export function appearOut(element: HTMLElement, spec: AppearSpec) {
  const tokens = readMotion(element)
  if (tokens.reduced || !spec.out) return
  const options = transition(tokens, spec.out.ease ?? spec.ease ?? "house", spec.out.ms ?? spec.ms ?? 150)
  const keyframes: Record<string, number | string> = keyframesFor(element, tokens, spec.out)
  if (spec.out.height) Object.assign(keyframes, { height: [element.offsetHeight, 0] })
  if (spec.out.height) element.style.overflow = "hidden"
  return held(element, animate(element, keyframes, options))
}

/** The enter and leave handlers for presence(): appear (and cascade the rows) in, appear out. */
export function appearing(spec: AppearSpec, options: { cascade?: boolean | CascadeOptions } = {}) {
  const cascade = options.cascade === true ? {} : options.cascade || null
  return {
    onEnter: (element: HTMLElement) => (cascade ? together(appearIn(element, spec), cascadeIn(element, cascade)) : appearIn(element, spec)),
    onLeave: (element: HTMLElement) => appearOut(element, spec),
  }
}

/** The same for content that replaces content (Direction), with an optional cascade. */
export function directing(options: { cascade?: boolean | CascadeOptions } = {}) {
  const cascade = options.cascade === true ? {} : options.cascade || null
  return {
    onEnter: (element: HTMLElement) => (cascade ? together(directionIn(element), cascadeIn(element, cascade)) : directionIn(element)),
    onLeave: (element: HTMLElement) => directionOut(element),
  }
}
