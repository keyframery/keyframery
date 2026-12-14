import type { JSX } from "@solidjs/web"

export function entranceRef(ref: JSX.Ref<HTMLDivElement>) {
  return ref
}

export const entrance = [
  "transition-opacity duration-[calc(240ms*var(--kf-speed,1))] ease-house data-starting-style:opacity-0 motion-reduce:transition-none",
].join(" ")
