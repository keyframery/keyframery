/* The Motion engine's view of Keyframery's motion tokens.

   Everything is read from the element's own computed style, so a `data-motion` style, a preset,
   a scoped wrapper and the preset's "gentle" reduced-motion setting all apply to Motion exactly as
   they do to CSS. The CSS engine reads the same variables:

     --kf-speed       duration multiplier            (Subtle 0.7)
     --kf-flourish    how much of the decoration     (Subtle 0)
     --kf-spring-zeta / --kf-spring-omega   the --ease-spring curve as a spring (omega 0 = house tween)
     --kf-pop-zeta    / --kf-pop-omega      the --ease-pop curve as a spring

   Missing variables fall back to Springy, the same fallback the CSS classes use
   (`var(--kf-speed,1)`, `var(--kf-flourish,1)`), so a project without our tokens keeps working. */

import { motionTransition, STYLE_SPRINGS, type SpringShape, TWEEN } from "./motion-spring-core"

export type Ease = "house" | "spring" | "pop"

export type MotionTokens = {
  speed: number
  flourish: number
  spring: SpringShape
  pop: SpringShape
  reduced: boolean
}

const number = (style: CSSStyleDeclaration, name: string) => {
  const value = parseFloat(style.getPropertyValue(name))
  return Number.isFinite(value) ? value : null
}

const shape = (style: CSSStyleDeclaration, name: "spring" | "pop"): SpringShape => {
  const zeta = number(style, `--kf-${name}-zeta`)
  const omega = number(style, `--kf-${name}-omega`)
  return zeta === null || omega === null ? STYLE_SPRINGS.springy[name] : { zeta, omega }
}

/** Whether the visitor asked their system for less motion. */
export function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** The motion tokens in force on `element`. */
export function readMotion(element: Element): MotionTokens {
  const style = getComputedStyle(element)
  return {
    speed: number(style, "--kf-speed") ?? 1,
    flourish: number(style, "--kf-flourish") ?? 1,
    spring: shape(style, "spring"),
    pop: shape(style, "pop"),
    reduced: prefersReducedMotion(),
  }
}

/** The Motion transition for one move: `baseMs` is the duration written in the CSS engine
    (`calc(<baseMs>ms * var(--kf-speed))`). Pass `flourish: true` for an entrance or decoration
    whose duration also scales with --kf-flourish; at flourish 0 it lands at once. */
export function transition(tokens: MotionTokens, ease: Ease, baseMs: number, options: { flourish?: boolean; delayMs?: number } = {}) {
  const scale = tokens.speed * (options.flourish ? tokens.flourish : 1)
  const duration = baseMs * scale
  const delay = ((options.delayMs ?? 0) * scale) / 1000
  if (duration <= 0) return { duration: 0, delay }
  const curve = ease === "house" ? TWEEN : tokens[ease]
  return { ...motionTransition(curve, duration), delay }
}

/** A flourish amount: `amount(tokens, 0.04)` is 0.04 at full flourish and 0 in Subtle. Use it for the
    decorative part of a move (extra travel, overshoot scale, blur), never for its feedback part. */
export function amount(tokens: MotionTokens, full: number): number {
  return full * tokens.flourish
}
