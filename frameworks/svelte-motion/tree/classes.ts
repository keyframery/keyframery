import { cn } from "$lib/utils"

export const classes = cn(
  cn(
    "relative isolate [anchor-scope:--kf-tree-hl,--kf-tree-sel]",
    "[&_[data-kf-tree-hl]]:[anchor-name:--kf-tree-hl]",
    "[&_[data-slot=tree-label]:is([data-selected],[data-current])]:[anchor-name:--kf-tree-sel]",
    "[&_[data-slot=tree-label][data-kf-tree-hl]:is([data-selected],[data-current])]:[anchor-name:--kf-tree-hl,--kf-tree-sel]",
    "before:pointer-events-none before:absolute before:-z-10 before:bg-[color-mix(in_oklch,currentColor_6%,transparent)]",
    "before:[position-anchor:--kf-tree-hl] before:top-[anchor(top)] before:right-[anchor(right)] before:bottom-[anchor(bottom)] before:left-[anchor(left)]",
    "before:transition-[opacity,scale] before:duration-[calc(200ms*var(--kf-speed,1))] before:ease-house",
    "data-kf-glide:before:[transition:top_calc(360ms*var(--kf-speed,1))_var(--ease-spring),right_calc(360ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(360ms*var(--kf-speed,1))_var(--ease-spring),left_calc(360ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(200ms*var(--kf-speed,1))_var(--ease-house),scale_calc(200ms*var(--kf-speed,1))_var(--ease-house)]",
    "data-kf-idle:before:scale-[0.96] data-kf-idle:before:opacity-0 not-has-[[data-kf-tree-hl]]:before:opacity-0",
    "after:pointer-events-none after:absolute after:-z-10 after:bg-[color-mix(in_oklch,currentColor_10%,transparent)]",
    "after:[position-anchor:--kf-tree-sel] after:top-[anchor(top)] after:right-[anchor(right)] after:bottom-[anchor(bottom)] after:left-[anchor(left)]",
    "after:transition-[opacity] after:duration-[calc(200ms*var(--kf-speed,1))] after:ease-house",
    "data-kf-ready:after:[transition:top_calc(380ms*var(--kf-speed,1))_var(--ease-spring),right_calc(380ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(380ms*var(--kf-speed,1))_var(--ease-spring),left_calc(380ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(200ms*var(--kf-speed,1))_var(--ease-house)]",
    "not-has-[[data-slot=tree-label]:is([data-selected],[data-current])]:after:opacity-0",
    "has-[[data-ending-style]_[data-slot=tree-label]:is([data-selected],[data-current])]:after:opacity-0",
    "motion-reduce:before:[transition:none]! motion-reduce:after:[transition:none]!",
  ),
  cn(
    "flex min-w-0 flex-col text-[13px] outline-none",
    "before:rounded-[var(--tree-radius,8px)] before:bg-[color-mix(in_oklab,var(--tree-accent,var(--accent))_45%,transparent)] dark:before:bg-[color-mix(in_oklab,var(--tree-accent,var(--accent))_40%,transparent)]",
    "after:rounded-[var(--tree-radius,8px)] after:bg-[var(--tree-accent,var(--accent))] dark:after:bg-[var(--tree-accent,var(--accent))]",
  ),
)
