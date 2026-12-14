import type { JSX } from "@solidjs/web"

export function entranceRef(ref: JSX.Ref<HTMLDivElement>) {
  return ref
}

export const entrance = [
  "group/alert [interpolate-size:allow-keywords]",
  "transition-[opacity,translate,scale,filter,height,padding-block,margin-block] duration-[calc(520ms*var(--kf-speed,1))] ease-spring",
  "data-starting-style:-translate-y-[calc(0.5rem+0.25rem*var(--kf-flourish,1))] data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-starting-style:blur-[calc(6px*var(--kf-flourish,1))]",
  "data-ending-style:h-0 data-ending-style:overflow-hidden data-ending-style:py-0 data-ending-style:my-0",
  "data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-ending-style:blur-[calc(4px*var(--kf-flourish,1))]",
  "data-ending-style:duration-[calc(260ms*var(--kf-speed,1))] data-ending-style:ease-house",
].join(" ")
