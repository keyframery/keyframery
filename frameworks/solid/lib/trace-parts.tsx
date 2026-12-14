import { aiClasses, aiRef } from "./ai-motion"
import { type ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
/* Animated trace, on UI SDK's core. UI SDK ships no trace, so its lines are defined in
   `../../../src/components/core/trace` with `definePrimitive` and rendered here; a line that expands is UI SDK's
   collapsible (through Keyframery's animated collapsible primitive). This file adds motion only.
   Colours, radii and spacing stay yours (style `data-status`).

   - Cascade: lines rise in one after another as they arrive.
   - Shimmer: a running line's title has a light passing through it; it stops for reduced motion.
   - Draw and Pop: with no icon given, the mark follows the status: a spinner while running, and a
     tick that pops in and draws itself when the step is done.
   - Height and Cascade: a row opens to its real height and its detail rises in; the chevron turns
     on a spring.
   The cascade, the tick's pop and draw and the press depth scale with --kf-flourish; the shimmer and
   the spinner say "working" and always run. */

import { createParts } from "@ui-sdk/solid/primitive"

import {
  Collapsible as CollapsibleRoot,
  CollapsibleTrigger as CollapsibleTriggerPart,
} from "@ui-sdk/solid/collapsible"
import { CollapsiblePanel as CollapsiblePanelPart } from "../collapsible"
import { trace } from "../../../src/components/core/trace"
import { cn, withClass, content as renderContent } from "./utils"

const parts = createParts(trace, { root: "div", line: "span", icon: "span", title: "span", description: "span" })

const keyframes = [
  "@keyframes kf-trace-row{from{opacity:0;translate:0 8px;filter:blur(4px)}}",
  "@keyframes kf-trace-shimmer{from{background-position:100% 0}to{background-position:0% 0}}",
  "@keyframes kf-trace-tick{from{stroke-dashoffset:1}}",
  "@keyframes kf-trace-pop{from{scale:0.4;opacity:0}}",
].join("")

/* Each direct child (a line, a link, a row that expands) rises in a beat after the one above it. */
function Trace(inputProps: ComponentProps<typeof parts.Root>) {
  const props = omit(inputProps, "class")
  return (
    <>
      <style>
        {keyframes}
      </style>
      <parts.Root
        class={withClass(
          cn(
            "*:animate-[kf-trace-row_calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards]",
            "*:[animation-delay:calc((min(sibling-index(),10)-1)*calc(55ms*var(--kf-speed,1))*var(--kf-flourish,1))]",
            "motion-reduce:*:animate-none!",
          ),
          inputProps.class,
        )}
        {...props}
      />
    </>
  )
}

function TraceLine(inputProps: ComponentProps<typeof parts.Line>) {
  const props = omit(inputProps, "class")
  return <parts.Line class={withClass("group/trace-line", inputProps.class)} {...props} />
}

/* The light runs across the text of a running title. Its colour is the text's own, so it works on
   any theme. */
function TraceTitle(inputProps: ComponentProps<typeof parts.Title>) {
  const props = omit(inputProps, "class")
  return (
    <parts.Title
      class={withClass(
        cn(
          "group-data-[status=running]/trace-line:bg-[linear-gradient(90deg,currentColor_0%,currentColor_38%,color-mix(in_oklch,currentColor_25%,transparent)_50%,currentColor_62%,currentColor_100%)]",
          "group-data-[status=running]/trace-line:bg-[length:250%_100%] group-data-[status=running]/trace-line:bg-clip-text group-data-[status=running]/trace-line:[-webkit-text-fill-color:transparent]",
          "group-data-[status=running]/trace-line:animate-[kf-trace-shimmer_calc(1800ms*var(--kf-speed,1))_var(--ease-house)_infinite]",
          "motion-reduce:animate-none! motion-reduce:bg-none! motion-reduce:[-webkit-text-fill-color:currentColor]!",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

const TraceDescription = parts.Description

/* The mark for each status, when the icon is given no children. All four are there; the line's
   `data-status` shows one. A mark that starts showing replays its animation, so the tick pops in and
   draws itself the moment a step finishes. */
const pop = "animate-[kf-trace-pop_calc(380ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-pop)_backwards] motion-reduce:animate-none"

function StatusMarks() {
  return (
    <>
      <svg data-mark="running" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" class="hidden animate-spin [animation-duration:calc(800ms*var(--kf-speed,1))] group-data-[status=running]/trace-line:block motion-reduce:[animation-duration:calc(2400ms*var(--kf-speed,1))]">
        <circle cx="8" cy="8" r="5.75" opacity="0.25" />
        <path d="M8 2.25A5.75 5.75 0 0 1 13.75 8" />
      </svg>
      <svg data-mark="pending" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2.2" class="hidden group-data-[status=pending]/trace-line:block">
        <circle cx="8" cy="8" r="5.25" />
      </svg>
      <svg data-mark="error" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" class={cn("hidden group-data-[status=error]/trace-line:block", pop)}>
        <circle cx="8" cy="8" r="5.75" />
        <path d="M8 5v3.25M8 10.75v.01" />
      </svg>
      <svg data-mark="done" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class={cn("hidden group-data-done/trace-line:block", pop)}>
        <circle cx="8" cy="8" r="5.75" />
        <path
          d="M5.5 8.25 7.25 10l3.25-3.75"
          pathLength={1}
          class="[stroke-dasharray:1] animate-[kf-trace-tick_calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(120ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards] motion-reduce:animate-none"
        />
      </svg>
    </>
  )
}

/* Decorative. With no children it shows its line's status; pass your own icon to name the action. */
function TraceIcon(inputProps: ComponentProps<typeof parts.Icon>) {
  const props = omit(inputProps, "children")
  return <parts.Icon {...props}>{inputProps.children ?? <StatusMarks />}</parts.Icon>
}

/* A row that expands: UI SDK's collapsible. */
const TraceCollapsible = CollapsibleRoot

/* The button around a line. It adds a chevron after the line that turns down on a spring as the row opens. */
function TraceCollapsibleTrigger(inputProps: ComponentProps<typeof CollapsibleTriggerPart>) {
  const props = omit(inputProps, "ref", "class", "children")
  return (
    <CollapsibleTriggerPart
      class={withClass(aiClasses["trace"], inputProps.class)}
      {...props}
      ref={aiRef("trace", inputProps.ref)}
    >
      {(state) => (
        <>
          {renderContent(inputProps.children, state, undefined)}
          <span
            data-slot="trace-chevron"
            aria-hidden="true"
            class="inline-grid shrink-0 place-items-center transition-[rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring group-data-open/trace-trigger:rotate-90 rtl:-scale-x-100 motion-reduce:transition-none!"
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

/* The detail: opens to its real height, and its children rise in one after another (from the
   collapsible primitive). */
const TraceCollapsibleContent = CollapsiblePanelPart

export {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
}
export type { TraceStatus } from "../../../src/components/core/trace"
