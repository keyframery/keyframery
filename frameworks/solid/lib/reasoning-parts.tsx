import { aiClasses, aiRef } from "./ai-motion"
import { type JSX, type ComponentProps } from "@solidjs/web"
import { omit, createSignal, createEffect, createContext, useContext } from "solid-js"
/* Animated reasoning, on UI SDK's core. UI SDK ships none, so its timing is defined in
   `../../../src/components/core/reasoning` with `definePrimitive` and rendered here; opening and closing is UI
   SDK's collapsible (through Keyframery's animated collapsible primitive), and the thinking itself is
   Keyframery's streaming markdown. This file adds motion only. Colours, type and spacing stay yours
   (style `data-streaming` and the `data-slot` of each part).

   - Shimmer: while it thinks, a light passes through "Thinking…"; it stops for reduced motion.
   - Height and Cascade: the thinking opens to its real height on its own when streaming starts and
     closes when it ends (unless the reader toggled it); the chevron turns on a spring.
   - Follow: while it streams, the thinking keeps its newest line in view.
   The shimmer says "working" and always runs; the cascade and the press depth scale with
   --kf-flourish, and the height always animates. */

import { createParts } from "@ui-sdk/solid/primitive"

import {
  Collapsible as CollapsibleRoot,
  CollapsibleTrigger as CollapsibleTriggerPart,
} from "@ui-sdk/solid/collapsible"
import { CollapsiblePanel as CollapsiblePanelPart } from "../collapsible"
import { Markdown } from "../markdown"
import { reasoning } from "../../../src/components/core/reasoning"
import { cn, withClass } from "./utils"

const parts = createParts(reasoning, { root: "div", label: "span" })

const keyframes = "@keyframes kf-reasoning-shimmer{from{background-position:100% 0}to{background-position:0% 0}}"

const ReasoningContext = createContext<{ streaming: boolean }>({ streaming: false })

type CollapsibleProps = ComponentProps<typeof CollapsibleRoot>
type OpenChangeDetails = Parameters<NonNullable<CollapsibleProps["onOpenChange"]>>[1]

type ReasoningProps = Omit<ComponentProps<typeof parts.Root>, "children"> & {
  /** True while the model is still thinking: the trigger shimmers and the thinking shows. */
  streaming?: boolean
  /** How long it thought, in seconds. Without it, the time between `streaming` turning on and off. */
  duration?: number
  /** Close on its own when the thinking ends, unless the reader toggled it. Default true. */
  autoClose?: boolean
  /** Open at first, when not streaming. */
  defaultOpen?: boolean
  /** Controlled open state. Streaming starting and ending still asks for a change through `onOpenChange`. */
  open?: boolean
  /** Called with the new open state, from the reader or from streaming starting and ending (no details then). */
  onOpenChange?: (open: boolean, details?: OpenChangeDetails) => void
  children?: JSX.Element
}

/* Opens on its own while streaming, closes when it ends; a reader's toggle wins until the next stream. */
function Reasoning(inputProps: ReasoningProps) {
  const props = omit(inputProps, "streaming", "duration", "autoClose", "defaultOpen", "open", "onOpenChange", "class", "children")
  const [auto, setAuto] = createSignal((inputProps.streaming ?? false) || (inputProps.defaultOpen ?? false))
  const [chosen, setChosen] = createSignal<boolean | undefined>(undefined)
  let was = (inputProps.streaming ?? false)
  createEffect(() => (inputProps.streaming ?? false), (next) => {
    if (next === was) return
    was = next
    if (next) setChosen(undefined)
    if (!next && (!(inputProps.autoClose ?? true) || chosen() !== undefined)) return
    setAuto(next)
    inputProps.onOpenChange?.(next)
  })

  const open = () => inputProps.open ?? chosen() ?? auto()
  const context = { get streaming() { return (inputProps.streaming ?? false) } }

  return (
    <ReasoningContext value={context}>
      <style>
        {keyframes}
      </style>
      <parts.Root streaming={(inputProps.streaming ?? false)} duration={inputProps.duration} class={inputProps.class} {...props}>
        <CollapsibleRoot
          open={open()}
          onOpenChange={(next, details) => {
            setChosen(next)
            inputProps.onOpenChange?.(next, details)
          }}
        >
          {inputProps.children}
        </CollapsibleRoot>
      </parts.Root>
    </ReasoningContext>
  )
}

/* "Thinking…" with a light passing through it while it streams, "Thought for 12s" after. */
function ReasoningLabel(inputProps: Omit<ComponentProps<typeof parts.Label>, "children"> & {
  thinkingLabel?: JSX.Element
  doneLabel?: (seconds: number | undefined) => JSX.Element
}) {
  const props = omit(inputProps, "thinkingLabel", "doneLabel", "class")
  return (
    <parts.Label
      class={withClass(
        cn(
          "data-streaming:bg-[linear-gradient(90deg,currentColor_0%,currentColor_38%,color-mix(in_oklch,currentColor_25%,transparent)_50%,currentColor_62%,currentColor_100%)]",
          "data-streaming:bg-[length:250%_100%] data-streaming:bg-clip-text data-streaming:[-webkit-text-fill-color:transparent]",
          "data-streaming:animate-[kf-reasoning-shimmer_calc(1800ms*var(--kf-speed,1))_var(--ease-house)_infinite]",
          "motion-reduce:animate-none! motion-reduce:bg-none! motion-reduce:[-webkit-text-fill-color:currentColor]!",
        ),
        inputProps.class,
      )}
      {...props}
    >
      {(state) => (state.streaming ? (inputProps.thinkingLabel ?? "Thinking…") : (inputProps.doneLabel ?? ((seconds) => (seconds === undefined ? "Thought for a few seconds" : `Thought for ${seconds}s`)))(state.seconds))}
    </parts.Label>
  )
}

/* The button. With no children it shows the label, then a chevron that turns down as it opens. */
function ReasoningTrigger(inputProps: ComponentProps<typeof CollapsibleTriggerPart> & Pick<ComponentProps<typeof ReasoningLabel>, "thinkingLabel" | "doneLabel">) {
  const props = omit(inputProps, "ref", "class", "children", "thinkingLabel", "doneLabel")
  return (
    <CollapsibleTriggerPart
      class={withClass(
        aiClasses["reasoning"],
        inputProps.class,
      )}
      {...props}
      ref={aiRef("reasoning", inputProps.ref)}
    >
      {(state) => (
        <>
          {inputProps.children === undefined ? (
            <ReasoningLabel thinkingLabel={inputProps.thinkingLabel} doneLabel={inputProps.doneLabel} />
          ) : typeof inputProps.children === "function" ? (
            inputProps.children(state)
          ) : (
            inputProps.children
          )}
          <span
            data-slot="reasoning-chevron"
            aria-hidden="true"
            class="inline-grid shrink-0 place-items-center transition-[rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring group-data-open/reasoning-trigger:rotate-90 rtl:-scale-x-100 motion-reduce:transition-none!"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3.5">
              <path d="m6 4 4 4-4 4" />
            </svg>
          </span>
        </>
      )}
    </CollapsibleTriggerPart>
  )
}

/* The thinking: opens to its real height and its content rises in (from the collapsible primitive).
   A string is rendered as streaming markdown; while it streams, the newest line stays in view. */
function ReasoningContent(inputProps: Omit<ComponentProps<typeof CollapsiblePanelPart>, "children"> & { children?: JSX.Element }) {
  const props = omit(inputProps, "class", "children")
  const context = useContext(ReasoningContext)
  const streaming = () => context.streaming
  const scroller = { current: null as HTMLDivElement | null }
  createEffect(() => [streaming(), inputProps.children], () => {
    const el = scroller.current
    if (el && streaming()) el.scrollTop = el.scrollHeight
  })
  return (
    <CollapsiblePanelPart class={inputProps.class} {...props}>
      <div ref={(el) => { scroller.current = el }} data-slot="reasoning-scroll">
        {typeof inputProps.children === "string" ? <Markdown streaming={streaming()} caret={false}>{inputProps.children}</Markdown> : inputProps.children}
      </div>
    </CollapsiblePanelPart>
  )
}

export { Reasoning, ReasoningContent, ReasoningContext, ReasoningLabel, ReasoningTrigger }
export type { ReasoningProps }
