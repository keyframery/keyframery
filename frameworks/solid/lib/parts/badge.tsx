import { For, omit } from "solid-js"
import type { JSX } from "@solidjs/web"
/* Animated badge, on UI SDK's core. UI SDK ships no badge, so the behaviour is defined in
   `../../../../src/components/core/badge` with `definePrimitive` and rendered here with shadcn's part name: swap
   the import and keep your markup. This file adds motion only. Colours, radii and spacing stay yours.

   - The badge pops in when it mounts.
   - Roll: a `count` is drawn as one column of digits per place that slides to its value on a spring,
     so it rolls up when it grows and down when it shrinks.
   - `dot`: the status dot pops and sends out one ring each time what the badge says changes
     (`data-pulse` on the dot). Nothing pulses on the first render.
   The pop-in, the roll and the ping are flourish: their durations scale with --kf-flourish, so at 0
   the badge, its digits and its dot are simply there. */

import { createParts, type PartProps, usePart, usePrimitive } from "@ui-sdk/solid/primitive"
import type { StateOf } from "@ui-sdk/core"

import { badge, roll } from "../../../../src/components/core/badge"
import { cn, withClass } from "../utils"

type BadgeRootState = StateOf<typeof badge, "root">

/* Two copies of each keyframe, one per `data-pulse` value: switching the animation name restarts it. */
const keyframes =
  "@keyframes kf-badge-in{from{opacity:0;scale:.6}}" +
  "@keyframes kf-badge-in-b{from{opacity:0;scale:.6}}" +
  "@keyframes kf-badge-ping{from{opacity:.55;scale:1}to{opacity:0;scale:3.4}}" +
  "@keyframes kf-badge-ping-b{from{opacity:.55;scale:1}to{opacity:0;scale:3.4}}"

const { Root: RollRoot, Digit: RollDigit } = createParts(roll, { root: "span", digit: "span" })

/* Roll: each digit is a column of 0 to 9 that slides to its value on a spring. Columns are keyed
   from the right, so a new leading digit rises in from below instead of every digit shifting.
   Exported for other numbers. */
function Roll(input: { text: string; class?: string }) {
  return (
    <RollRoot
      text={input.text}
      class={cn(
        "inline-flex h-[1lh] overflow-hidden whitespace-pre tabular-nums [mask-image:linear-gradient(transparent,black_18%,black_82%,transparent)]",
        input.class,
      )}
    >
      {(state) =>
        <For each={state.places}>{(place) => (
          <RollDigit
            value={place}
            class={(digit) =>
              digit.digit === undefined
                ? undefined
                : "flex flex-col transition-[translate] duration-[calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] starting:[translate:0_1lh] motion-reduce:transition-none!"
            }
          >
            {(digit) =>
              digit.digit === undefined
                ? digit.char
                : Array.from({ length: 10 }, (_, d) => (
                    <span class="h-[1lh]">
                      {d}
                    </span>
                  ))
            }
          </RollDigit>
        )}</For>
      }
    </RollRoot>
  )
}

/* The status dot: a solid core (`before`) and a ring (`after`) that spreads and fades. Both play
   on each change, keyed on `data-pulse`. */
function BadgeDot(input: PartProps<"span", StateOf<typeof badge, "dot">>) {
  const props = omit(input, "class")
  return usePart(
    badge,
    "dot",
    () => ({}),
    {
      ...props,
      class: withClass(
        cn(
          "relative inline-block size-1.5 shrink-0",
          "before:absolute before:inset-0 before:rounded-full before:bg-current",
          "after:absolute after:inset-0 after:rounded-full after:bg-current after:opacity-0",
          "data-[pulse=odd]:before:animate-[kf-badge-in_calc(420ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-pop)_backwards]",
          "data-[pulse=even]:before:animate-[kf-badge-in-b_calc(420ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-pop)_backwards]",
          "data-[pulse=odd]:after:animate-[kf-badge-ping_calc(800ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)]",
          "data-[pulse=even]:after:animate-[kf-badge-ping-b_calc(800ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)]",
          "motion-reduce:before:animate-none! motion-reduce:after:animate-none!",
        ),
        input.class,
      ),
    },
    "span",
  )
}

function textOf(node: unknown): string {
  return typeof node === "string" || typeof node === "number" ? String(node) : ""
}

function Badge(input: Omit<PartProps<"span", BadgeRootState>, "children"> & {
  /** Renders the number as rolling digits that roll up or down when it changes. */
  count?: number
  /** Above this, shows `max+`. */
  max?: number
  /** A leading status dot that pulses once whenever the badge's value (count or text) changes. */
  dot?: boolean
  children?: JSX.Element | ((state: BadgeRootState) => JSX.Element)
}) {
  const props = omit(input, "class", "count", "max", "dot", "children")
  const handle = usePrimitive(badge, () => ({ count: input.count, max: input.max, dot: input.dot, text: textOf(input.children) }))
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
          class: withClass(
            "animate-[kf-badge-in_calc(380ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-pop)_backwards] motion-reduce:animate-none!",
            input.class,
          ),
          children: (state: BadgeRootState) => (
            <>
              {state.dot && <BadgeDot />}
              {state.count !== undefined && (
                <>
                  <Roll text={state.countText} />
                  <span class="sr-only">{state.countText}</span>
                </>
              )}
              {typeof input.children === "function" ? input.children(state) : input.children}
            </>
          ),
        },
        "span",
      )}
    </>
  )
}

export { Badge, BadgeDot, Roll }
