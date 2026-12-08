export const contextTheme = "[--menu-surface:var(--context-menu-face,var(--popover))] [--menu-ink:var(--context-menu-ink,var(--popover-foreground))] [--menu-highlight:var(--context-menu-accent,var(--accent))] [--menu-danger:var(--context-menu-danger,var(--destructive))] [--menu-radius:var(--context-menu-radius,14px)] [--menu-item-radius:var(--context-menu-item-radius,8px)] [--menu-row-height:var(--context-menu-row-height,2rem)]"

/* The Context Menu's explicit sheet exits at React's fixed scale. */
export const contextMenuMotion =
  "data-starting-style:[translate:0_0] data-starting-style:scale-[calc(0.95-0.35*var(--kf-flourish,1))] data-starting-style:blur-[calc(8px*var(--kf-flourish,1))] data-ending-style:scale-[0.94] motion-reduce:data-starting-style:scale-100 motion-reduce:data-starting-style:blur-none motion-reduce:data-ending-style:scale-100"
