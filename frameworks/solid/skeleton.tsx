import { omit, type ComponentProps } from "solid-js"
export * from "./lib/parts/skeleton"

/* Styled skeleton: the animated primitive plus the Keyframery look. */

/* Theming: inherit these optional variables; unset values retain the original light/dark tokens.
   --skeleton-face: Placeholder fill (default: --foreground at 7%; 8% in dark).
   --skeleton-sweep: Shimmer band (default: --background at 80%; --foreground at 10% in dark).
   --skeleton-radius: Placeholder corners (default: 8px).
 */

import { Skeleton as SkeletonPrimitive, SkeletonSwap as SkeletonSwapPrimitive } from "./lib/parts/skeleton"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

/* A faint tint of the text colour, so it sits on any surface; in light mode the sweep is a band of
   the background colour, in dark mode a slightly lighter tint. */
const look = cn(
  "rounded-[var(--skeleton-radius,8px)] bg-[var(--skeleton-face,color-mix(in_oklab,var(--foreground)_7%,transparent))] dark:bg-[var(--skeleton-face,color-mix(in_oklab,var(--foreground)_8%,transparent))]",
  "[--kf-shimmer:var(--skeleton-sweep,color-mix(in_oklch,var(--background)_80%,transparent))] dark:[--kf-shimmer:var(--skeleton-sweep,color-mix(in_oklch,var(--foreground)_10%,transparent))]",
)

function Skeleton(input: ComponentProps<typeof SkeletonPrimitive> & SpeedProps) {
  const props = omit(input, "speed", "class")
  return (
    <Speed speed={input.speed}>
      <SkeletonPrimitive
        class={withClass(look, input.class)}
        {...props}
      />
    </Speed>
  )
}

const SkeletonSwap = SkeletonSwapPrimitive

export { Skeleton, SkeletonSwap }
