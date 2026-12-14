import { cn } from "../utils"
export const contextMenuMotion = cn(
  "data-starting-style:[translate:0_0] data-starting-style:scale-[calc(0.95-0.35*var(--kf-flourish,1))] data-starting-style:blur-[calc(8px*var(--kf-flourish,1))]",
  "data-ending-style:scale-[0.94]",
  /* Reduced motion: appear in place, no scale or blur. */
  "motion-reduce:data-starting-style:scale-100 motion-reduce:data-starting-style:blur-none motion-reduce:data-ending-style:scale-100",
)
