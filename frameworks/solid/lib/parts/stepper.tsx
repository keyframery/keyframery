import { omit } from "solid-js"
/* Animated stepper, on UI SDK's core. Its behaviour, which differs from UI SDK's own Stepper, is defined in
   `../../../../src/components/core/stepper` with `definePrimitive` and rendered here. This file adds motion only.
   Colours, radii and spacing stay yours.

   - Draw: the connector to the next step fills from its start once that step is reached, so the line
     draws itself up to the current step (and back when someone returns).
   - Draw: a finished step's number gives way to a check that draws itself; the indicator pops.
   - Direction: a step's panel arrives from the side someone moved toward (from the right going on,
     from the left going back; from below and above in a vertical stepper), as the tab panels do.
   - The check's draw, the number's shrink and blur, the panel's slide and blur and the press scale
     with --kf-flourish; the connector's fill stays. */

import type { StateOf } from "@ui-sdk/core"
import { type PartProps, usePart, usePrimitive } from "@ui-sdk/solid/primitive"

import { stepper, type StepperOptions, type StepperStep as StepperStepData } from "../../../../src/components/core/stepper"
import { cn, withClass } from "../utils"

const keyframes = "@keyframes kf-stepper-check{from{stroke-dashoffset:1}}"

type StepperProps = StepperOptions & Omit<PartProps<"div", StateOf<typeof stepper, "root">>, "defaultValue">

/* The stepper. Put a `StepperList` (it renders every step from `steps` unless you give it items) and
   any `StepperPanel`s inside. */
function Stepper(input: StepperProps) {
  const props = omit(input, "steps", "value", "defaultValue", "onValueChange", "completed", "interactive", "linear", "orientation")
  const handle = usePrimitive(stepper, () => ({ steps: input.steps, value: input.value, defaultValue: input.defaultValue, onValueChange: input.onValueChange, completed: input.completed, interactive: input.interactive, linear: input.linear, orientation: input.orientation }))
  const root = usePart(handle, "root", () => ({}), props, "div")
  return (
    <>
      <style>
        {keyframes}
      </style>
      {root}
    </>
  )
}

/* The ordered list of steps. Its children can be a function of the steps; without children it
   renders each one bare (indicator, title, description, connector). */
function StepperList(input: PartProps<"ol", StateOf<typeof stepper, "list">>) {
  const props = omit(input, "class", "children")
  return usePart(
    stepper,
    "list",
    () => ({}),
    {
      ...props,
      class: input.class,
      children:
        input.children ??
        ((state) =>
          state.steps.map((step) => (
            <StepperItem value={step.value}>
              <StepperStep value={step.value}>
                <StepperIndicator value={step.value} />
                <span>
                  <StepperTitle>{step.label}</StepperTitle>{" "}
                  {step.description && <StepperDescription>{step.description}</StepperDescription>}
                </span>
              </StepperStep>
              <StepperConnector value={step.value} />
            </StepperItem>
          ))),
    },
    "ol",
  )
}

function StepperItem(input: { value: string } & PartProps<"li", StateOf<typeof stepper, "item">>) {
  const props = omit(input, "class")
  return usePart(stepper, "item", () => ({ value: props.value }), { ...props, class: input.class }, "li")
}

/* The step: a button in an interactive stepper, a span in a progress strip. */
function StepperStep(input: { value: string } & PartProps<"button", StateOf<typeof stepper, "step">>) {
  const props = omit(input, "value", "class")
  return usePart(
    stepper,
    "step",
    () => ({ value: input.value }),
    {
      ...props,
      class: withClass("transition-[scale] duration-[calc(240ms*var(--kf-speed,1))] ease-pop data-reachable:active:scale-[calc(1-0.03*var(--kf-flourish,1))] motion-reduce:transition-none!", input.class),
    },
    "button",
  )
}

/* The number, or once finished a check that draws itself. With no children it renders both and lets
   `data-state` choose. */
function StepperIndicator(input: { value?: string } & PartProps<"span", StateOf<typeof stepper, "indicator">>) {
  const props = omit(input, "value", "class", "children")
  return usePart(
    stepper,
    "indicator",
    () => ((input.value === undefined ? {} : { value: input.value }) as { value: string }),
    {
      ...props,
      class: withClass(
        cn(
          "relative grid place-items-center *:[grid-area:1/1]",
          "transition-[background-color,color,box-shadow,scale] duration-[calc(420ms*var(--kf-speed,1))] ease-pop",
          "data-[state=current]:animate-none data-[state=complete]:[&_[data-check]]:opacity-100",
          "motion-reduce:transition-none!",
        ),
        input.class,
      ),
      children:
        input.children ??
        ((state) => (
          <>
            <span
              class={cn(
                "tabular-nums transition-[opacity,scale,filter] duration-[calc(260ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none!",
                state.state === "complete" || state.state === "error" ? "scale-[calc(1-0.5*var(--kf-flourish,1))] opacity-0 blur-[calc(2px*var(--kf-flourish,1))]" : "",
              )}
            >
              {state.index + 1}
            </span>
            {state.state === "complete" && (
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-3.5">
                <path
                  d="M3.5 8.5 6.5 11.5 12.5 4.75"
                  pathLength={1}
                  class="[stroke-dasharray:1] animate-[kf-stepper-check_calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(120ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards] motion-reduce:animate-none"
                />
              </svg>
            )}
            {state.state === "error" && (
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" class="size-3.5">
                <path d="M8 4.5v4.25" />
                <path d="M8 11.5h.01" />
              </svg>
            )}
          </>
        )),
    },
    "span",
  )
}

function StepperTitle(input: PartProps<"span">) {
  const props = omit(input, "class")
  return usePart(stepper, "title", () => ({}), { ...props, class: input.class }, "span")
}

function StepperDescription(input: PartProps<"span">) {
  const props = omit(input, "class")
  return usePart(stepper, "description", () => ({}), { ...props, class: input.class }, "span")
}

/* The line to the next step. Its `::after` is the fill: give it a colour and it draws itself from
   the start (left, or the top in a vertical stepper) once the next step is reached. */
function StepperConnector(input: { value?: string } & PartProps<"span", StateOf<typeof stepper, "connector">>) {
  const props = omit(input, "value", "class")
  return usePart(
    stepper,
    "connector",
    () => ((input.value === undefined ? {} : { value: input.value }) as { value: string }),
    {
      ...props,
      class: withClass(
        cn(
          "relative overflow-hidden after:absolute after:inset-0 after:content-['']",
          "after:origin-left rtl:after:origin-right after:scale-x-0 data-[orientation=vertical]:after:origin-top data-[orientation=vertical]:after:scale-x-100 data-[orientation=vertical]:after:scale-y-0",
          "after:transition-[scale] after:duration-[calc(300ms*var(--kf-speed,1))] after:ease-house",
          "data-filled:after:scale-x-100 data-[orientation=vertical]:data-filled:after:scale-y-100 data-filled:after:duration-[calc(560ms*var(--kf-speed,1))]",
          "motion-reduce:after:transition-none!",
        ),
        input.class,
      ),
    },
    "span",
  )
}

/* A step's content, shown while it is current. It arrives from the side someone moved toward. */
function StepperPanel(input: { value: string } & PartProps<"div", StateOf<typeof stepper, "panel">>) {
  const props = omit(input, "value", "class")
  return usePart(
    stepper,
    "panel",
    () => ({ value: input.value }),
    {
      ...props,
      class: withClass(
        cn(
          "transition-[opacity,translate,filter] duration-[calc(460ms*var(--kf-speed,1))] ease-spring",
          "starting:opacity-0 starting:blur-[calc(6px*var(--kf-flourish,1))]",
          "data-[direction=forward]:starting:translate-x-[calc(2rem*var(--kf-flourish,1))] data-[direction=backward]:starting:-translate-x-[calc(2rem*var(--kf-flourish,1))]",
          "data-[orientation=vertical]:data-[direction=forward]:starting:translate-x-0 data-[orientation=vertical]:data-[direction=forward]:starting:translate-y-[calc(1.5rem*var(--kf-flourish,1))]",
          "data-[orientation=vertical]:data-[direction=backward]:starting:translate-x-0 data-[orientation=vertical]:data-[direction=backward]:starting:-translate-y-[calc(1.5rem*var(--kf-flourish,1))]",
          "motion-reduce:transition-none!",
        ),
        input.class,
      ),
    },
    "div",
  )
}

export {
  Stepper,
  StepperConnector,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperPanel,
  StepperStep,
  StepperTitle,
}
export type { StepperOptions, StepperStepData }
