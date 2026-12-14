import { omit, type ComponentProps } from "solid-js"
import type { JSX } from "@solidjs/web"
/* Animated native select, on UI SDK's core. UI SDK ships a custom Select; this keeps the browser's own
   picker. The behaviour is defined in `../../../../src/components/core/native-select` with `definePrimitive` and
   rendered here. This file adds motion only. Colours, radii, shadows and spacing stay yours.

   - Direction: the chosen option's label is drawn over the select (whose own text is transparent),
     so a new choice can rise in from below with a blur while the old one leaves upward.
   - The chevron dips once on each change.
   - Press: the whole field gives a little under the pointer and pops back.
   - The focus ring closes in on a spring, as on Keyframery's Input.
   The label's rise, the chevron's dip, the press and the ring's close-in scale with --kf-flourish;
   at 0 the new label simply replaces the old and the ring fades on. */

import { createParts, type PartProps, usePart } from "@ui-sdk/solid/primitive"
import type { StateOf } from "@ui-sdk/core"

import { nativeSelect, type NativeSelectOptions } from "../../../../src/components/core/native-select"
import { cn, withClass } from "../utils"

/* UI SDK accepts a class name or a function of state; keep both working. */

const {
  Root: NativeSelectRoot,
  Control: NativeSelectControlPart,
  Icon: NativeSelectIconPart,
  Option: NativeSelectOptionPart,
  Optgroup: NativeSelectOptGroupPart,
} = createParts(nativeSelect, {
  root: "div",
  control: "select",
  icon: "span",
  option: "option",
  optgroup: "optgroup",
})

const keyframes =
  "@keyframes kf-native-select-in{from{opacity:0;translate:0 .75em;filter:blur(3px)}}" +
  "@keyframes kf-native-select-out{to{opacity:0;translate:0 -.75em;filter:blur(3px)}}" +
  "@keyframes kf-native-select-dip{40%{translate:0 3px}}"

/* The focus ring is the outline: it starts 10px out and closes in on a spring (Keyframery's Input recipe). */
const ringMotion = cn(
  "outline-offset-[calc(10px*var(--kf-flourish,1))] focus-visible:outline-offset-0",
  "[transition:outline-offset_calc(160ms*var(--kf-speed,1))_var(--ease-house),outline-width_calc(160ms*var(--kf-speed,1))_var(--ease-house),outline-color_0s_linear_calc(160ms*var(--kf-speed,1)),box-shadow_calc(150ms*var(--kf-speed,1))_var(--ease-house),background-color_calc(150ms*var(--kf-speed,1))_var(--ease-house)]",
  "focus-visible:[transition:outline-offset_calc((150ms+750ms*var(--kf-flourish,1))*var(--kf-speed,1))_var(--ease-spring),outline-width_calc((150ms+750ms*var(--kf-flourish,1))*var(--kf-speed,1))_var(--ease-spring),outline-color_calc((150ms+550ms*var(--kf-flourish,1))*var(--kf-speed,1))_var(--ease-house),box-shadow_calc(150ms*var(--kf-speed,1))_var(--ease-house),background-color_calc(150ms*var(--kf-speed,1))_var(--ease-house)]",
  "motion-reduce:[transition:none]!",
)

/* The <select> itself. Its own text is transparent: the value part draws the label. Options get the
   system's colours back, so the menu stays readable where the browser styles it. */
function NativeSelectControl(input: ComponentProps<typeof NativeSelectControlPart>) {
  const props = omit(input, "class")
  return (
    <NativeSelectControlPart
      class={withClass(
        cn(
          "w-full min-w-0 appearance-none text-transparent", ringMotion,
        ),
        input.class,
      )}
      {...props}
    />
  )
}

/* The chosen option's label, over the select. Each change replays: the old label rises out, the new
   one rises in. Before the first change it simply sits there. */
function NativeSelectValue(input: PartProps<"span", StateOf<typeof nativeSelect, "value">>) {
  const props = omit(input, "class")
  return usePart(
    nativeSelect,
    "value",
    () => ({}),
    {
      ...props,
      class: withClass("pointer-events-none absolute inset-0 grid items-center overflow-hidden *:[grid-area:1/1] *:truncate", input.class),
      children: (state) => (
        <>
          {state.changes > 0 && state.previous ? (
            <span
              data-slot="native-select-value-previous"
              class="animate-[kf-native-select-out_calc(220ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_forwards] motion-reduce:hidden"
            >
              {state.previous}
            </span>
          ) : null}
          <span
            class={cn(
              state.changes > 0 &&
                "animate-[kf-native-select-in_calc(480ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_both] motion-reduce:animate-none",
            )}
          >
            {state.label}
          </span>
        </>
      ),
    },
    "span",
  )
}

function ChevronDown() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
    </svg>
  )
}

/* The chevron. It dips once each time the value changes. */
function NativeSelectIcon(input: ComponentProps<typeof NativeSelectIconPart>) {
  const props = omit(input, "class", "children")
  return (
    <NativeSelectIconPart class={withClass("pointer-events-none absolute grid place-items-center", input.class)} {...props}>
      {input.children ?? <ChevronDown />}
    </NativeSelectIconPart>
  )
}

function NativeSelectOption(input: ComponentProps<typeof NativeSelectOptionPart>) {
  const props = omit(input, "class")
  return <NativeSelectOptionPart class={withClass("bg-[Canvas] text-[CanvasText]", input.class)} {...props} />
}

function NativeSelectOptGroup(input: ComponentProps<typeof NativeSelectOptGroupPart>) {
  const props = omit(input, "class")
  return <NativeSelectOptGroupPart class={withClass("bg-[Canvas] text-[CanvasText]", input.class)} {...props} />
}

type NativeSelectProps = NativeSelectOptions &
  Omit<ComponentProps<typeof NativeSelectControlPart>, keyof NativeSelectOptions> & {
    /** Class names for the wrapper that holds the select, its label and the chevron. */
    wrapperClassName?: string
    /** Class names for the label drawn over the select. */
    valueClassName?: string
    /** Class names for the chevron. */
    iconClassName?: string
    /** Your own chevron. */
    icon?: JSX.Element
  }

/* The whole field: wrapper, select, label and chevron. Props for the <select> (`name`, `id`,
   `aria-label`, `required`, `class`) go to the select. */
function NativeSelect(input: NativeSelectProps) {
  const props = omit(input, "value", "defaultValue", "onValueChange", "size", "disabled", "invalid", "wrapperClassName", "valueClassName", "iconClassName", "icon")
  return (
    <NativeSelectRoot
      value={input.value}
      defaultValue={input.defaultValue}
      onValueChange={input.onValueChange}
      size={input.size}
      disabled={input.disabled}
      invalid={input.invalid}
      class={cn(
        "group/native-select relative isolate",
        "[transition:scale_calc(260ms*var(--kf-speed,1))_var(--ease-pop)] not-data-disabled:has-[select:active]:scale-[calc(1-0.015*var(--kf-flourish,1))] not-data-disabled:has-[select:active]:[transition-duration:calc(100ms*var(--kf-speed,1))]",
        "motion-reduce:[transition:none]!",
        input.wrapperClassName,
      )}
    >
      <style>
        {keyframes}
      </style>
      <NativeSelectControl {...props} />
      <NativeSelectValue class={input.valueClassName} />
      <NativeSelectIcon class={input.iconClassName}>
        {(state) =>
          input.icon ?? (
            <span
              class={cn(
                "grid place-items-center",
                state.changes > 0 &&
                  "animate-[kf-native-select-dip_calc(420ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)] motion-reduce:animate-none",
              )}
            >
              <ChevronDown />
            </span>
          )
        }
      </NativeSelectIcon>
    </NativeSelectRoot>
  )
}

export { NativeSelect, NativeSelectControl, NativeSelectIcon, NativeSelectOptGroup, NativeSelectOption, NativeSelectRoot, NativeSelectValue }
