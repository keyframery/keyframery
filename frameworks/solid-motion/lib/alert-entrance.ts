import type { JSX } from "@solidjs/web"
import * as kf from "../../../src/components/core/motion/moves"
import { moveRef } from "./move-ref"

export function entranceRef(ref: JSX.Ref<HTMLDivElement>) {
  return moveRef([kf.engine, (el) => kf.presence(el, kf.appearing({ ms: 520, ease: "spring", from: { y: [-8, -4], scale: [0.96, 0], opacity: 0, blur: [0, 6] }, out: { height: true, scale: [0.98, 0], opacity: 0, blur: [0, 4], ms: 260, ease: "house" } }))], ref)
}

export const entrance = "group/alert [interpolate-size:allow-keywords] [transition:padding-block_calc(520ms*var(--kf-speed,1))_var(--ease-spring),margin-block_calc(520ms*var(--kf-speed,1))_var(--ease-spring)] motion-reduce:[transition:none]"
