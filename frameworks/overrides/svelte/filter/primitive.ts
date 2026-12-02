import { createParts, type PrimitiveHandle } from "@ui-sdk/svelte/primitive"
import { getContext } from "svelte"
import { createSubscriber } from "svelte/reactivity"

import { filter, filterBar, filterValues } from "$lib/components/keyframery/core/filter-core"
import { cn } from "$lib/utils"

export const filterKey = Symbol("kf-filter")
export const filterRollKey = Symbol("kf-filter-roll")
export type FilterContext = {
  handle: PrimitiveHandle<typeof filter>
  getAnchor: () => HTMLElement | undefined
  setAnchor: (element: HTMLElement | undefined) => void
}

export function useFilter(part: string) {
  const context = getContext<FilterContext | undefined>(filterKey)
  if (!context) throw new Error(`${part} must be inside a Filter.`)
  return context
}

export function useFilterState(part: string) {
  const { handle } = useFilter(part)
  const track = createSubscriber((update) => handle.instance.subscribe(update))
  return () => {
    track()
    return handle.state
  }
}

export const filterParts = createParts(filter, { root: "div" })
export const valuesParts = createParts(filterValues, { root: "span" })

export const filterBarParts = createParts(filterBar, { root: "div", reset: "button" })

/* Every chip and its contents share one press. */
export const press =
  "transition-[scale,background-color,box-shadow,color] duration-[calc(200ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.04*var(--kf-flourish,1))] motion-reduce:transition-none!"

/* The combobox primitive's motion (src/components/primitives/combobox.tsx), for the parts the filter renders. */
export const comboboxPress =
  "transition-[scale,color,background-color,opacity] duration-[calc(200ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.1*var(--kf-flourish,1))] motion-reduce:transition-none!"
export const comboboxRow = cn(
  "transition-[opacity,translate,filter] duration-[calc(420ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [transition-delay:calc((min(sibling-index(),10)-1)*calc(32ms*var(--kf-speed,1))*var(--kf-flourish,1))]",
  "group-data-starting-style/kf-content:translate-y-2 group-data-starting-style/kf-content:opacity-0 group-data-starting-style/kf-content:blur-[4px]",
  "group-data-ending-style/kf-content:[transition-delay:0ms]",
  "group-data-starting-style/kf-content:transition-none",
  "data-highlighted:[anchor-name:--kf-hl]",
  "motion-reduce:transition-none!",
)
export const comboboxTrigger = cn(
  comboboxPress,
  "[&_svg]:transition-[rotate] [&_svg]:duration-[calc(420ms*var(--kf-speed,1))] [&_svg]:ease-spring data-open:[&_svg]:rotate-180 motion-reduce:[&_svg]:transition-none",
)
export const comboboxContent = cn(
  "group/kf-content origin-(--transform-origin) transition-[opacity,scale,translate,filter] duration-[calc(380ms*var(--kf-speed,1))] ease-spring",
  "data-starting-style:scale-[calc(0.95-0.09*var(--kf-flourish,1))] data-starting-style:opacity-0 data-starting-style:blur-[calc(6px*var(--kf-flourish,1))]",
  "data-[side=bottom]:data-starting-style:-translate-y-2 data-[side=top]:data-starting-style:translate-y-2",
  "data-[side=left]:data-starting-style:translate-x-2 data-[side=right]:data-starting-style:-translate-x-2",
  "data-[presentation=sheet]:data-starting-style:scale-100 data-[presentation=sheet]:data-starting-style:blur-none data-[presentation=sheet]:data-starting-style:translate-none data-[presentation=sheet]:data-ending-style:scale-100 data-[presentation=sheet]:data-ending-style:blur-none data-[presentation=sheet]:data-ending-style:translate-none",
  "data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:blur-[calc(2px*var(--kf-flourish,1))] data-ending-style:duration-[calc(150ms*var(--kf-speed,1))] data-ending-style:ease-house",
  "motion-reduce:transition-none!",
)
export const comboboxList = cn(
  "relative isolate [anchor-scope:--kf-hl]",
  "before:pointer-events-none before:absolute before:-z-10 before:bg-[color-mix(in_oklch,currentColor_9%,transparent)] before:opacity-0",
  "before:[position-anchor:--kf-hl] before:top-[anchor(top)] before:right-[anchor(right)] before:bottom-[anchor(bottom)] before:left-[anchor(left)]",
  "before:transition-[top,right,bottom,left,opacity] before:duration-[calc(260ms*var(--kf-speed,1))] before:ease-spring",
  "has-[[data-highlighted]]:before:opacity-100",
  "motion-reduce:before:transition-none!",
)

/* An option row's look (ui layer), shared by FilterOption and FilterClear. */
export const row =
  "group/item relative flex min-h-8 cursor-default items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-[13px] leading-[1.3] outline-none select-none data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-40"
