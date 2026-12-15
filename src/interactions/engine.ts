/** The default build uses the scene's own CSS and direct manipulation.
    The Motion build supplies the same callback contract from motion.ts. */
export type MotionDriver = (
  element: Element,
  duration: number,
  update: (progress: number) => void,
  options?: {
    ease?: "house" | "spring" | "pop" | "linear"
    delay?: number
    exact?: boolean
    complete?: () => void
  },
) => () => void

export const motion: MotionDriver | undefined = undefined
