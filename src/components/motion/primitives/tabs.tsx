"use client"

/* Animated drop-in for `@ui-sdk/react/tabs`, Motion engine: same parts, same props, same look as
   the CSS engine (src/components/primitives/tabs.tsx). Installed at the same path, so the styled
   tabs and every template run on Motion unchanged. The moves are shared with Vue and Svelte
   (src/components/core/motion/moves.ts). */

import {
  TabsIndicator as TabsIndicatorPart,
  TabsList as TabsListPart,
  TabsPanel as TabsPanelPart,
  TabsTab as TabsTabPart,
} from "@ui-sdk/react/tabs"
import * as React from "react"

import { directionIn, directionOut, engine, presence, press, stretch } from "@/components/core/motion/moves"
import { useMove } from "@/components/motion/use-move"
import { cn } from "@/lib/utils"

function withClass<S>(base: string, className: string | ((state: S) => string | undefined) | undefined) {
  return typeof className === "function" ? (state: S) => cn(base, className(state)) : cn(base, className)
}

export * from "@ui-sdk/react/tabs"

function TabsList({ className, ...props }: React.ComponentProps<typeof TabsListPart>) {
  return <TabsListPart className={withClass("relative isolate", className)} {...props} />
}

function TabsTab({ ref, ...props }: React.ComponentProps<typeof TabsTabPart>) {
  return <TabsTabPart ref={useMove(ref as React.Ref<HTMLElement>, engine, (el) => press(el))} {...props} />
}

function TabsIndicator({ ref, className, ...props }: React.ComponentProps<typeof TabsIndicatorPart>) {
  return (
    <TabsIndicatorPart
      ref={useMove(ref as React.Ref<HTMLElement>, engine, (el) => stretch(el, { prefix: "active-tab" }))}
      className={withClass("pointer-events-none absolute", className)}
      {...props}
    />
  )
}

/* Optional: put the panels inside TabsPanels and the one leaving overlaps the one arriving. */
function TabsPanels({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="tabs-panels" className={cn("group/panels grid min-w-0", className)} {...props} />
}

function TabsPanel({ ref, className, ...props }: React.ComponentProps<typeof TabsPanelPart>) {
  return (
    <TabsPanelPart
      ref={useMove(ref as React.Ref<HTMLElement>, engine, (el) => presence(el, { onEnter: (e) => directionIn(e), onLeave: (e) => directionOut(e) }))}
      className={withClass(
        "group-data-[slot=tabs-panels]/panels:[grid-area:1/1] data-ending-style:hidden group-data-[slot=tabs-panels]/panels:data-ending-style:block",
        className,
      )}
      {...props}
    />
  )
}

export { TabsIndicator, TabsList, TabsPanel, TabsPanels, TabsTab }
