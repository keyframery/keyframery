import type { JSX } from "@solidjs/web"
import { appearing, engine, presence, press } from "../../../src/components/core/motion/moves"
import { moveRef } from "./move-ref"

export function aiRef<T extends HTMLElement>(name: "bubble" | "reasoning" | "tool-call" | "trace", ref: JSX.Ref<T>) {
  const bind = moveRef([engine, name === "bubble"
    ? el => presence(el, appearing({ ms: 560, ease: "pop", from: { scale: [0.95, -0.35], y: [8, 0], opacity: 0, blur: [0, 6] } }))
    : el => press(el, { scale: name === "tool-call" ? 0.01 : 0.02 }),
  ])
  return ref ? [ref, bind] : bind
}

export const aiClasses = {
  bubble: "",
  "reasoning": "group/reasoning-trigger",
  "tool-call": "group/tool-call-trigger [transition:background-color_calc(220ms*var(--kf-speed,1))_var(--ease-pop),color_calc(220ms*var(--kf-speed,1))_var(--ease-pop)] motion-reduce:[transition:none]",
  "trace": "group/trace-trigger",
}
