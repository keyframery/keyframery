/* The spring behind every Keyframery motion curve, shared by both engines.

   A curve is a damped spring on normalised time: `zeta` is its damping ratio (1 = no overshoot)
   and `omega` its natural frequency over the whole duration (t from 0 to 1). The CSS engine writes
   it as a `linear()` easing over `calc(Nms * var(--kf-speed))`; the Motion engine turns the same
   two numbers into a physical spring over the same duration, so a Springy tab feels the same in
   both. `omega: 0` means "no spring": the house ease-out tween (Subtle, and reduced motion set to
   gentle). Plain TypeScript: no DOM, no framework. */

export type SpringShape = { zeta: number; omega: number }

/** The house ease-out, as CSS and as Motion's cubic-bezier array. */
export const HOUSE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
export const HOUSE_BEZIER = [0.22, 1, 0.36, 1] as const

/** No spring: the house tween. */
export const TWEEN: SpringShape = { zeta: 1, omega: 0 }

/** Where a spring released at 0 is at normalised time t. */
export function springAt({ zeta, omega }: SpringShape, t: number): number {
  if (zeta >= 1) return 1 - Math.exp(-omega * t) * (1 + omega * t)
  const damped = omega * Math.sqrt(1 - zeta ** 2)
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(damped * t) + (zeta / Math.sqrt(1 - zeta ** 2)) * Math.sin(damped * t))
}

/** The damping ratio that overshoots by `overshoot` (0.05 = 5%). 0 gives critical damping. */
export function zetaForOvershoot(overshoot: number): number {
  return overshoot <= 0 ? 1 : -Math.log(overshoot) / Math.sqrt(Math.PI ** 2 + Math.log(overshoot) ** 2)
}

/** The slowest spring of this damping that has settled (within 0.3%) over the last tenth. */
export function settlingOmega(zeta: number): number {
  let omega = 4
  while (omega < 60 && Array.from({ length: 11 }, (_, i) => 0.9 + i / 100).some((t) => Math.abs(springAt({ zeta, omega }, t) - 1) > 0.003)) omega += 0.25
  return omega
}

/** The spring a preset's bounce setting asks for. */
export function springForOvershoot(overshoot: number): SpringShape {
  const zeta = zetaForOvershoot(overshoot)
  return { zeta, omega: settlingOmega(zeta) }
}

const round = (value: number) => Math.round(value * 1000) / 1000

/** A spring as a CSS linear() easing, settled by the end. */
export function springEasing(shape: SpringShape): string {
  if (shape.omega === 0) return HOUSE_EASE
  const points = Array.from({ length: 39 }, (_, i) => (i + 1) / 40).map((t) => round(springAt(shape, t)).toFixed(3))
  return `linear(0, ${points.join(", ")}, 1)`
}

/** The springs of the four expressive styles, fitted to their linear() curves in src/index.css
    (scripts/tests/motion-spring.test.mjs checks every point is within 0.005). */
export const STYLE_SPRINGS = {
  subtle: { spring: TWEEN, pop: TWEEN },
  springy: { spring: { zeta: 0.68, omega: 10.16 }, pop: { zeta: 0.5, omega: 13.84 } },
  calm: { spring: { zeta: 0.998, omega: 8.44 }, pop: { zeta: 0.798, omega: 8 } },
  snappy: { spring: { zeta: 0.848, omega: 8.04 }, pop: { zeta: 0.678, omega: 9.58 } },
  playful: { spring: { zeta: 0.56, omega: 9.72 }, pop: { zeta: 0.37, omega: 15.06 } },
} as const satisfies Record<string, { spring: SpringShape; pop: SpringShape }>

/** A Motion transition (motion.dev) that follows `shape` over `durationMs`: a physical spring
    whose stiffness and damping make it trace the same curve as the CSS linear() easing. */
export function motionTransition(shape: SpringShape, durationMs: number) {
  const seconds = Math.max(durationMs, 1) / 1000
  if (shape.omega === 0) return { type: "tween" as const, duration: seconds, ease: [...HOUSE_BEZIER] as [number, number, number, number] }
  const omega = shape.omega / seconds
  return { type: "spring" as const, stiffness: omega ** 2, damping: 2 * shape.zeta * omega, mass: 1, restDelta: 0.001, restSpeed: 0.01 }
}
