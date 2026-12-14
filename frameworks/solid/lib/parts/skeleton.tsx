import { omit, type ComponentProps } from "solid-js"
import type { JSX } from "@solidjs/web"
/* Animated skeleton, on UI SDK's core. UI SDK ships no skeleton, so the behaviour is defined in
   `../../../../src/components/core/skeleton` with `definePrimitive` and rendered here with shadcn's part name
   (Skeleton) plus SkeletonSwap. This file adds motion only. Colours, radii and sizes stay yours.

   - Shimmer: a soft band of light sweeps across each block, then rests a moment (`data-shimmer`).
   - Swap: when `loading` ends, the placeholders fade out and each direct child of the content rises
     out of a light blur, one after another. Both layers share one grid cell, so nothing jumps.
   The shimmer and the cross-fade are feedback. The rise, blur and stagger scale with --kf-flourish. */

import { createParts } from "@ui-sdk/solid/primitive"
import type { StateOf } from "@ui-sdk/core"

import { skeleton, skeletonSwap } from "../../../../src/components/core/skeleton"
import { cn, withClass } from "../utils"

/* The sweep crosses, then rests a moment before the next one. */
const keyframes = "@keyframes kf-shimmer{0%{translate:-100% 0}62%,100%{translate:100% 0}}"

const { Root: SkeletonRoot } = createParts(skeleton, { root: "div" })
const swap = createParts(skeletonSwap, { root: "div", fallback: "div", content: "div" })

/* Shimmer: the band follows the text colour by default; set --kf-shimmer to change it. With reduced
   motion the block stays still. */
function Skeleton(input: ComponentProps<typeof SkeletonRoot>) {
  const props = omit(input, "class")
  return (
    <>
      <style>
        {keyframes}
      </style>
      <SkeletonRoot
        class={withClass<StateOf<typeof skeleton, "root">>(
          cn(
            "relative isolate overflow-hidden",
            "data-shimmer:after:absolute data-shimmer:after:inset-0 data-shimmer:after:bg-[linear-gradient(90deg,transparent,var(--kf-shimmer,color-mix(in_oklch,currentColor_7%,transparent))_50%,transparent)]",
            "data-shimmer:after:-translate-x-full data-shimmer:after:animate-[kf-shimmer_calc(1800ms*var(--kf-speed,1))_var(--ease-house)_infinite]",
            "motion-reduce:after:hidden motion-reduce:after:animate-none!",
          ),
          input.class,
        )}
        {...props}
      />
    </>
  )
}

type SwapState = StateOf<typeof skeletonSwap, "root">

/* Shows `fallback` (your skeletons) while `loading`, then crossfades to `children`. Content that
   mounts only once loaded gets the same entrance through @starting-style. */
function SkeletonSwap(input: Omit<ComponentProps<typeof swap.Root>, "loading" | "children"> & {
  loading: boolean
  fallback: JSX.Element
  /** Classes for the content layer, whose direct children cascade in. */
  contentClassName?: string
  children?: JSX.Element
}) {
  const props = omit(input, "loading", "fallback", "class", "contentClassName", "children")
  return (
    <swap.Root loading={input.loading} class={withClass<SwapState>("grid", input.class)} {...props}>
      <swap.Fallback
        class={cn(
          "[grid-area:1/1] transition-[opacity,filter] duration-[calc(240ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none!",
          "not-data-loading:pointer-events-none not-data-loading:opacity-0 not-data-loading:blur-[calc(2px*var(--kf-flourish,1))] not-data-loading:[&_[data-slot=skeleton]]:after:[animation-play-state:paused]",
        )}
      >
        {input.fallback}
      </swap.Fallback>
      <swap.Content
        class={cn(
          "[grid-area:1/1]",
          "*:transition-[opacity,translate,filter] *:duration-[calc(560ms*var(--kf-speed,1))] *:ease-spring",
          "*:starting:translate-y-[calc(0.75rem*var(--kf-flourish,1))] *:starting:opacity-0 *:starting:blur-[calc(6px*var(--kf-flourish,1))]",
          "*:[transition-delay:calc(calc(90ms*var(--kf-speed,1))+(min(sibling-index(),10)-1)*calc(60ms*var(--kf-speed,1))*var(--kf-flourish,1))]",
          "data-loading:*:translate-y-[calc(0.75rem*var(--kf-flourish,1))] data-loading:*:opacity-0 data-loading:*:blur-[calc(6px*var(--kf-flourish,1))] data-loading:*:duration-[calc(160ms*var(--kf-speed,1))] data-loading:*:ease-house data-loading:*:[transition-delay:0ms]",
          "motion-reduce:*:transition-none",
          input.contentClassName,
        )}
      >
        {input.children}
      </swap.Content>
    </swap.Root>
  )
}

export { Skeleton, SkeletonSwap }
