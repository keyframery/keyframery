import { For, Show, omit, type ComponentProps } from "solid-js"
import type { JSX } from "@solidjs/web"
/* Animated stats, on UI SDK's core. UI SDK ships no stat, so the behaviour is defined in
   `../../../../src/components/core/stat` with `definePrimitive` and rendered here: `Stat` with `StatLabel`,
   `StatValue`, `StatDelta`, `StatComparison`, `StatIcon` and `StatChart` (which holds a Sparkline),
   and `StatGroup` for several on one surface. This file adds motion only. Colours, radii, type and
   spacing stay yours (style `data-trend`, `data-tone` and `data-loading`).

   - Cascade: on arrival the parts rise out of a light blur one after another, label first.
   - Roll: the value and the delta roll digit by digit to each new number.
   - Flip: when the delta changes direction its colour crossfades (the styled arrow turns).
   - Loading: the parts keep their own geometry while loading; when it ends their ink fades back
     in, one after another. */

import type { StateOf } from "@ui-sdk/core"
import { createParts, type PartProps, usePart, usePrimitive } from "@ui-sdk/solid/primitive"

import { stat, statGroup, type StatOptions } from "../../../../src/components/core/stat"
import { cn, withClass } from "../utils"

type StatPart<Slot extends "root" | "label" | "value" | "delta" | "comparison" | "icon" | "chart", Tag extends keyof JSX.IntrinsicElements = "div"> = PartProps<Tag, StateOf<typeof stat, Slot>>

/* ---------------------------------------------------------------- Roll */

/* Roll: every digit is a column of 0 to 9 that slides to its value on a spring; other characters
   stay put. Positions are keyed from the right, so a new leading digit is added instead of
   everything shifting. Screen readers get the plain text. The roll scales with --kf-flourish: at 0
   the digits change in place. */
function Roll(input: { text: string; class?: string }) {
  const places = () => Array.from({ length: input.text.length }, (_, i) => input.text.length - i)
  return (
    <>
      <span class="sr-only">{input.text}</span>
      <span data-roll="" aria-hidden="true" class={cn("inline-flex h-[1lh] overflow-hidden whitespace-pre tabular-nums", input.class)}>
        <For each={places()}>{key => {
          const char = () => input.text.at(-key)!
          return <Show when={/\d/.test(char())} fallback={<span>{char()}</span>}>
            <span
              style={{ "--d": Number(char()), "--k": key } as JSX.CSSProperties}
              class="flex flex-col transition-[translate] duration-[calc(560ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [transition-delay:calc(min(var(--k),8)*calc(18ms*var(--kf-speed,1))*var(--kf-flourish,1))] [translate:0_calc(var(--d)*-1lh)] motion-reduce:transition-none!"
            >
              {Array.from({ length: 10 }, (_, d) => (
                <span class="h-[1lh]">
                  {d}
                </span>
              ))}
            </span>
          </Show>
        }}</For>
      </span>
    </>
  )
}

/* ---------------------------------------------------------------- motion */

const keyframes = "@keyframes kf-stat-part{from{opacity:0;translate:0 10px;filter:blur(5px)}}"

/* Each part rises in after the one before it; while loading its ink is hidden (the styled part
   draws the placeholder), and when loading ends the ink comes back in the same order. The arrival
   and the stagger scale with --kf-flourish; the ink's fade back after loading is feedback. */
const partMotion = cn(
  "animate-[kf-stat-part_calc(560ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:animate-none",
  "[animation-delay:calc((calc(40ms*var(--kf-speed,1))+(min(sibling-index(),8)-1)*calc(60ms*var(--kf-speed,1)))*var(--kf-flourish,1))]",
  "transition-[color,background-color,opacity,filter] duration-[calc(420ms*var(--kf-speed,1))] ease-house",
  "[transition-delay:calc((min(sibling-index(),8)-1)*calc(50ms*var(--kf-speed,1))*var(--kf-flourish,1))] data-loading:[transition-delay:0ms]",
  "motion-reduce:transition-none",
)

/* ---------------------------------------------------------------- stat */

type StatProps = StatOptions & Omit<StatPart<"root">, keyof StatOptions>

/** One number. With no children it shows its label, value and delta. */
function Stat(input: StatProps) {
  const props = omit(input, "label", "value", "formatValue", "delta", "formatDelta", "downIsGood", "flatThreshold", "loading", "class", "children")
  const handle = usePrimitive(stat, () => ({ label: input.label, value: input.value, formatValue: input.formatValue, delta: input.delta, formatDelta: input.formatDelta, downIsGood: input.downIsGood, flatThreshold: input.flatThreshold, loading: input.loading }))
  return (
    <>
      <style>
        {keyframes}
      </style>
      {usePart(
        handle,
        "root",
        () => ({}),
        {
          ...props,
          class: withClass("group/stat relative min-w-0", input.class),
          get children() { return input.children ?? (
            <>
              <StatLabel />
              <StatValue />
              <StatDelta />
            </>
          ) },
        },
        "div",
      )}
    </>
  )
}

/** The label. With no children it shows the stat's `label`. */
function StatLabel(input: StatPart<"label">) {
  const props = omit(input, "class", "children")
  return usePart(stat, "label", () => ({}), { ...props, class: withClass(partMotion, input.class), children: input.children ?? ((state) => state.label) }, "div")
}

/** The number. With no children its formatted value Rolls to each new number. */
function StatValue(input: StatPart<"value">) {
  const props = omit(input, "class", "children")
  return usePart(stat, "value", () => ({}), { ...props, class: withClass(partMotion, input.class), children: input.children ?? ((state) => <Roll text={state.text} />) }, "div")
}

/** The change. With no children: its direction in words for screen readers, and its size, which Rolls. */
function StatDelta(input: StatPart<"delta">) {
  const props = omit(input, "class", "children")
  return usePart(
    stat,
    "delta",
    () => ({}),
    {
      ...props,
      class: withClass(partMotion, input.class),
      children:
        input.children ??
        ((state) => (
          <>
            <span class="sr-only">{state.words}</span>
            <span aria-hidden="true">{state.trend === "up" ? "+" : state.trend === "down" ? "−" : ""}</span>
            <span aria-hidden="true">
              <Roll text={state.text} />
            </span>
          </>
        )),
    },
    "div",
  )
}

/** What the delta compares against, like "vs last 30 days". */
function StatComparison(input: StatPart<"comparison">) {
  const props = omit(input, "class")
  return usePart(stat, "comparison", () => ({}), { ...props, class: withClass(partMotion, input.class) }, "div")
}

/** A small icon for the number. */
function StatIcon(input: StatPart<"icon">) {
  const props = omit(input, "class")
  return usePart(stat, "icon", () => ({}), { ...props, class: withClass(partMotion, input.class) }, "div")
}

/** Holds a Sparkline (or any small chart) under the number. Its `data-tone` matches the delta. */
function StatChart(input: StatPart<"chart">) {
  const props = omit(input, "class")
  return usePart(stat, "chart", () => ({}), { ...props, class: withClass(partMotion, input.class) }, "div")
}

/* ---------------------------------------------------------------- group */

const group = createParts(statGroup, { root: "div", grid: "div" })

/** Several stats as one object. Name it with `aria-label`. Its children go in its grid. */
function StatGroup(input: ComponentProps<typeof group.Root> & { gridClassName?: string }) {
  const props = omit(input, "class", "children", "gridClassName")
  return (
    <group.Root class={withClass("relative min-w-0", input.class)} {...props}>
      <group.Grid class={cn("grid", input.gridClassName)}>{input.children as JSX.Element}</group.Grid>
    </group.Root>
  )
}

export { Roll, Stat, StatChart, StatComparison, StatDelta, StatGroup, StatIcon, StatLabel, type StatProps, StatValue }
export { defaultFormatDelta, type StatTone, type StatTrend } from "../../../../src/components/core/stat"
