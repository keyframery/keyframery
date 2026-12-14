import { aiClasses, aiRef } from "./ai-motion"
import { type ComponentProps } from "@solidjs/web"
import { merge, omit, createContext, useContext } from "solid-js"
/* Animated tool call, on UI SDK's core. UI SDK ships no tool call, so its parts are defined in
   `../../../src/components/core/tool-call` with `definePrimitive` and rendered here; the body that opens is UI
   SDK's collapsible (through Keyframery's animated collapsible primitive), controlled by the tool
   call's own `open`, so the card is one component to an agent. This file adds motion only.
   Colours, radii and spacing stay yours (style `data-status`).

   Feedback (runs at any --kf-flourish):
   - Spinner: a running call's mark turns; a running title has a light passing through it.
   - Height: the body opens to its real height; the chevron turns.
   - Fade: a status label that changes fades in.
   Flourish (scaled by --kf-flourish, gone at 0):
   - Rise: the card rises in when it arrives.
   - Draw and Pop: the done tick pops in and draws itself; the failed and denied marks pop.
   - Direction: a new status label rises into place; the body's sections cascade in.
   - Press depth on the header. */

import type { StateOf } from "@ui-sdk/core"
import { type PartProps, usePart, usePrimitive, type PrimitiveHandle } from "@ui-sdk/solid/primitive"

import {
  Collapsible as CollapsibleRoot,
  CollapsibleTrigger as CollapsibleTriggerPart,
} from "@ui-sdk/solid/collapsible"
import { CollapsiblePanel as CollapsiblePanelPart } from "../collapsible"
import { statusLabels, toolCall, type ToolCallOptions } from "../../../src/components/core/tool-call"
import { cn, withClass, content as renderContent } from "./utils"

const keyframes = [
  "@keyframes kf-tool-call-in{from{opacity:0;translate:0 calc(8px*var(--kf-flourish,1));filter:blur(calc(4px*var(--kf-flourish,1)))}}",
  "@keyframes kf-tool-call-shimmer{from{background-position:100% 0}to{background-position:0% 0}}",
  "@keyframes kf-tool-call-tick{from{stroke-dashoffset:1}}",
  "@keyframes kf-tool-call-pop{from{scale:calc(1 - 0.6*var(--kf-flourish,1));opacity:0}}",
  "@keyframes kf-tool-call-label{from{opacity:0;translate:0 calc(6px*var(--kf-flourish,1));filter:blur(calc(3px*var(--kf-flourish,1)))}}",
].join("")

/* The instance, for the parts that hand changes back to it (the collapsible's open). */
const HandleContext = createContext<PrimitiveHandle<typeof toolCall> | null>(null)
/** The tool call around this part: its `state` and `api` (`setOpen`, `toggle`). */
function useToolCall() {
  const handle = useContext(HandleContext)
  if (!handle) throw new Error("Tool call parts must be inside <ToolCall>.")
  return handle
}

type RootProps = ToolCallOptions & Omit<PartProps<"div", StateOf<typeof toolCall, "root">>, "title">

/* The card rises in when it arrives. Its body is UI SDK's collapsible, controlled by the tool
   call's `open`: an agent's `setOpen` on the collapsible comes back here through `onOpenChange`. */
function ToolCall(inputProps: RootProps) {
  const props = omit(inputProps, "name", "title", "status", "input", "output", "error", "duration", "open", "defaultOpen", "onOpenChange", "openOnError", "class", "children")
  const handle = usePrimitive(toolCall, () => ({ name: inputProps.name, title: inputProps.title, status: inputProps.status, input: inputProps.input, output: inputProps.output, error: inputProps.error, duration: inputProps.duration, open: inputProps.open, defaultOpen: inputProps.defaultOpen, onOpenChange: inputProps.onOpenChange, openOnError: inputProps.openOnError }))
  const root = () => usePart(
    handle,
    "root",
    () => ({}),
    merge(props, {
      get class() { return withClass(
        "group/tool-call animate-[kf-tool-call-in_calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:animate-none",
        inputProps.class,
      ) },
      children: (state: StateOf<typeof toolCall, "root">) => (
        <CollapsibleRoot
          open={state.open}
          onOpenChange={(next, details) => handle.api.setOpen(next, details.event, "trigger-press")}
          class="contents"
        >
          {renderContent(inputProps.children, state, undefined)}
        </CollapsibleRoot>
      ),
    }),
    "div",
  )
  return (
    <HandleContext value={handle}>
      <style>
        {keyframes}
      </style>
      {root()}
    </HandleContext>
  )
}

/* The header: a button that opens the body, with a chevron after it that turns as it opens. */
function ToolCallTrigger(inputProps: ComponentProps<typeof CollapsibleTriggerPart>) {
  const props = omit(inputProps, "ref", "class", "children")
  return (
    <CollapsibleTriggerPart
      class={withClass(
        aiClasses["tool-call"],
        inputProps.class,
      )}
      {...props}
      ref={aiRef("tool-call", inputProps.ref)}
    >
      {(state) => (
        <>
          {renderContent(inputProps.children, state, undefined)}
          <span
            data-slot="tool-call-chevron"
            aria-hidden="true"
            class="inline-grid shrink-0 place-items-center transition-[rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring group-data-open/tool-call-trigger:rotate-180 motion-reduce:transition-none!"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3.5">
              <path d="m4 6 4 4 4-4" />
            </svg>
          </span>
        </>
      )}
    </CollapsibleTriggerPart>
  )
}

/* The body: opens to its real height, its sections rising in one after another. */
const ToolCallContent = CollapsiblePanelPart

/* The mark for each status, when the icon is given no children. All six are there; the card's
   `data-status` shows one. A mark that starts showing replays its animation, so the tick pops in
   and draws itself the moment the call finishes. */
const pop = "animate-[kf-tool-call-pop_calc(380ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-pop)_backwards] motion-reduce:animate-none"

function StatusMarks() {
  return (
    <>
      <svg data-mark="pending" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2.2" class={"hidden group-data-[status=pending]/tool-call:block"}>
        <circle cx="8" cy="8" r="5.25" />
      </svg>
      <svg data-mark="running" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" class={cn("hidden group-data-[status=running]/tool-call:block", "animate-spin [animation-duration:calc(800ms*var(--kf-speed,1))] motion-reduce:[animation-duration:calc(2400ms*var(--kf-speed,1))]")}>
        <circle cx="8" cy="8" r="5.75" opacity="0.22" />
        <path d="M8 2.25A5.75 5.75 0 0 1 13.75 8" />
      </svg>
      <svg data-mark="approval" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" class={cn("hidden group-data-[status=approval]/tool-call:block", pop)}>
        <circle cx="8" cy="8" r="5.75" />
        <path d="M6.5 6v4M9.5 6v4" />
      </svg>
      <svg data-mark="error" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" class={cn("hidden group-data-[status=error]/tool-call:block", pop)}>
        <circle cx="8" cy="8" r="5.75" />
        <path d="M8 5v3.25M8 10.75v.01" />
      </svg>
      <svg data-mark="denied" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" class={cn("hidden group-data-[status=denied]/tool-call:block", pop)}>
        <circle cx="8" cy="8" r="5.75" />
        <path d="m4 4 8 8" />
      </svg>
      <svg data-mark="done" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class={cn("hidden group-data-[status=done]/tool-call:block", pop)}>
        <circle cx="8" cy="8" r="5.75" />
        <path
          d="M5.5 8.25 7.25 10l3.25-3.75"
          pathLength={1}
          class="[stroke-dasharray:1] animate-[kf-tool-call-tick_calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(120ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards] motion-reduce:animate-none"
        />
      </svg>
    </>
  )
}

/* Decorative. With no children it shows the call's status; pass your own icon to name the tool. */
function ToolCallIcon(inputProps: PartProps<"span", StateOf<typeof toolCall, "icon">>) {
  const props = omit(inputProps, "children")
  return usePart(toolCall, "icon", () => ({}), merge(props, {  get children() { return inputProps.children ?? <StatusMarks /> } }), "span")
}

/* The light runs across a running title. Its colour is the text's own, so it works on any theme. */
function ToolCallTitle(inputProps: PartProps<"span", StateOf<typeof toolCall, "title">>) {
  const props = omit(inputProps, "class")
  return usePart(
    toolCall,
    "title",
    () => ({}),
    merge(props, {
      get class() { return withClass(
        cn(
          "group-data-[status=running]/tool-call:bg-[linear-gradient(90deg,currentColor_0%,currentColor_38%,color-mix(in_oklch,currentColor_30%,transparent)_50%,currentColor_62%,currentColor_100%)]",
          "group-data-[status=running]/tool-call:bg-[length:250%_100%] group-data-[status=running]/tool-call:bg-clip-text group-data-[status=running]/tool-call:[-webkit-text-fill-color:transparent]",
          "group-data-[status=running]/tool-call:animate-[kf-tool-call-shimmer_calc(1800ms*var(--kf-speed,1))_var(--ease-house)_infinite]",
          "motion-reduce:animate-none! motion-reduce:bg-none! motion-reduce:[-webkit-text-fill-color:currentColor]!",
        ),
        inputProps.class,
      ) },
    }),
    "span",
  )
}

function ToolCallName(props: PartProps<"code", StateOf<typeof toolCall, "name">>) {
  return usePart(toolCall, "name", () => ({}), props, "code")
}

/* The status in words. With no children it says the status ("Running", "Needs approval"); a new
   label rises into place. */
function ToolCallStatusText(inputProps: PartProps<"span", StateOf<typeof toolCall, "status">>) {
  const props = omit(inputProps, "class", "children")
  return usePart(
    toolCall,
    "status",
    () => ({}),
    merge(props, {
      get class() { return withClass("inline-grid", inputProps.class) },
      children: (state: StateOf<typeof toolCall, "status">) => (
        <span
          class="col-start-1 row-start-1 animate-[kf-tool-call-label_calc(360ms*var(--kf-speed,1))_var(--ease-spring)_backwards] motion-reduce:animate-none"
        >
          {typeof inputProps.children === "function" ? inputProps.children(state) : (inputProps.children ?? statusLabels[state.status])}
        </span>
      ),
    }),
    "span",
  )
}

function ToolCallDuration(props: PartProps<"span", StateOf<typeof toolCall, "duration">>) {
  return usePart(toolCall, "duration", () => ({}), props, "span")
}

/* "Input", "Output" or "Error": a label and its value. */
function ToolCallSection(inputProps: PartProps<"div", StateOf<typeof toolCall, "section">> & { kind?: "input" | "output" | "error" }) {
  const props = omit(inputProps, "kind")
  return usePart(toolCall, "section", () => ({ kind: inputProps.kind }), props, "div")
}

function ToolCallLabel(props: PartProps<"div", StateOf<typeof toolCall, "caption">>) {
  return usePart(toolCall, "caption", () => ({}), props, "div")
}

export {
  ToolCall,
  ToolCallContent,
  ToolCallDuration,
  ToolCallIcon,
  ToolCallLabel,
  ToolCallName,
  ToolCallSection,
  ToolCallStatusText,
  ToolCallTitle,
  ToolCallTrigger,
  useToolCall,
}
export { formatDuration, serialize, statusLabels, summarize, type ToolCallStatus } from "../../../src/components/core/tool-call"
