/* The CSS install uses the same press and entrance tokens as the Motion install. */
import type { JSX } from "@solidjs/web"

export function aiRef<T extends HTMLElement>(_name: "bubble" | "reasoning" | "tool-call" | "trace", ref: JSX.Ref<T>) {
  return ref
}

export const aiClasses = {
  bubble: [
    "transition-[scale,translate,opacity,filter] duration-[calc(560ms*var(--kf-speed,1))] ease-pop",
    "data-starting-style:scale-[calc(0.95-0.35*var(--kf-flourish,1))] data-starting-style:translate-y-2 data-starting-style:opacity-0 data-starting-style:blur-[calc(6px*var(--kf-flourish,1))] data-starting-style:transition-none",
    "motion-reduce:transition-none!",
  ].join(" "),
  "reasoning": "group/reasoning-trigger transition-[scale] duration-[calc(220ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.02*var(--kf-flourish,1))] motion-reduce:transition-none!",
  "tool-call": "group/tool-call-trigger transition-[scale,background-color,color] duration-[calc(220ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.01*var(--kf-flourish,1))] motion-reduce:transition-none!",
  "trace": "group/trace-trigger transition-[scale] duration-[calc(220ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.02*var(--kf-flourish,1))] motion-reduce:transition-none!",
}
