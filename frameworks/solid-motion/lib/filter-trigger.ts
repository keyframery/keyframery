import { engine, press } from "../../../src/components/core/motion/moves"
import { moveRef } from "./move-ref"

export const triggerMotion = "[transition:background-color_calc(200ms*var(--kf-speed,1))_var(--ease-pop),box-shadow_calc(200ms*var(--kf-speed,1))_var(--ease-pop),color_calc(200ms*var(--kf-speed,1))_var(--ease-pop)] motion-reduce:[transition:none]"
export function triggerRef(setAnchor: (element: HTMLElement | null) => void) {
  return moveRef([engine, el => press(el)], setAnchor)
}
