import type { Control } from "@/lib/controls"

// The same wrapper works for every framework. CSS changes are live, while
// initial state is read from the nearest configured ancestor on mount.
export type InteractionControl = Control & (
  | { css: `--${string}`; suffix?: string }
  | { attr: `data-kf-${string}` | "lang" }
)

export type InteractionControls = Readonly<Record<string, InteractionControl>>
