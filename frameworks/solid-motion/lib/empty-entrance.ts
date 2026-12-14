import type { JSX } from "@solidjs/web"
import * as kf from "../../../src/components/core/motion/moves"
import { moveRef } from "./move-ref"

export function entranceRef(ref: JSX.Ref<HTMLDivElement>) {
  return moveRef([kf.engine, (el) => kf.presence(el, kf.appearing({ ms: 240, ease: "house", from: { opacity: 0 } }))], ref)
}

export const entrance = ""
