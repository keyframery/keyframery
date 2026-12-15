import { animate } from "motion"
import { readMotion, transition } from "../components/core/motion/tokens"
import type { MotionDriver } from "./engine"

// A single interruptible clock for DOM projections, drawing and glyphs.
// Use the same spring fit as Keyframery's component installs. Recorded
// gestures keep real elapsed time even if the playback style changes.
export const motion: MotionDriver = (element, duration, update, options = {}) => {
  const { ease = "spring", delay = 0, exact = false, complete } = options
  const tokens = readMotion(element)
  if (tokens.reduced || duration <= 0) {
    update(1)
    complete?.()
    return () => {}
  }
  const scale = exact ? 1 : tokens.speed
  const timing = exact || ease === "linear"
    ? { ease: "linear" as const, duration: duration * scale / 1000, delay: delay * scale / 1000 }
    : transition(tokens, ease, duration, { delayMs: delay })
  const player = animate(0, 1, { ...timing, onUpdate: update, onComplete: complete })
  return () => player.stop()
}
