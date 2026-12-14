import { type JSX, type ComponentProps } from "@solidjs/web"
import { merge, omit, createContext, useContext, type Component } from "solid-js"
/* Animated questionnaire, on UI SDK's core. UI SDK ships no questionnaire, so the behaviour is
   defined in `../../../src/components/core/questionnaire` with `definePrimitive` and rendered here. The answer
   controls are UI SDK's radio group, checkbox group and input (through Keyframery's animated
   primitives), controlled from the questionnaire's state. This file adds motion only. Colours,
   radii, shadows and spacing stay yours.

   - Direction: put the items in `QuestionnaireItems` and the next question comes in from the right
     out of a blur while the one before leaves to the left; going back reverses it.
   - Cascade: the new question's title, description, answers and error rise in one after another.
   - Glide: one ring follows the chosen answer from row to row (the radio group's ring, anchored to
     the row).
   - Roll: the question number rolls; the progress fill grows on a spring.
   - Height and rise: an error opens under the answers.
   The slide, blurs, stagger, rise, digit roll and press scale with --kf-flourish; at 0 a question
   cross-fades, the number changes in place and the progress fill still grows. */

import type { StateOf } from "@ui-sdk/core"
import { type PartProps, usePart, usePrimitive, type PrimitiveHandle } from "@ui-sdk/solid/primitive"

import { Button } from "@ui-sdk/solid/button"
import { Checkbox, CheckboxGroup, CheckboxIndicator } from "@ui-sdk/solid/checkbox"
import { Input } from "@ui-sdk/solid/input"
import { RadioGroup } from "../radio"
import { Radio, RadioIndicator } from "@ui-sdk/solid/radio"
import { questionnaire, type QuestionnaireOptions } from "../../../src/components/core/questionnaire"
import { cn, withClass, content as renderContent } from "./utils"

/* The instance, for the parts that render one of UI SDK's own controls and hand its changes back:
   the radio group's `onValueChange` calls the questionnaire's `answer`. Behaviour stays in core. */
const HandleContext = createContext<PrimitiveHandle<typeof questionnaire> | null>(null)
function useQuestionnaire() {
  const handle = useContext(HandleContext)
  if (!handle) throw new Error("Questionnaire parts must be inside <Questionnaire>.")
  return handle
}

const keyframes = "@keyframes kf-questionnaire-error{from{opacity:0;translate:0 -4px;filter:blur(calc(3px*var(--kf-flourish,1)))}}"

type RootProps = QuestionnaireOptions &
  Omit<PartProps<"form", StateOf<typeof questionnaire, "root">>, "defaultValue" | "onSubmit"> & {
    /** The native submit, after every item validated. Prefer `onComplete`, which gets the answers. */
    onSubmit?: JSX.EventHandler<HTMLFormElement, SubmitEvent>
  }

function Questionnaire(inputProps: RootProps) {
  const props = omit(inputProps, "items", "item", "defaultItem", "onItemChange", "value", "defaultValue", "onValueChange", "shortcuts", "onComplete")
  const handle = usePrimitive(questionnaire, () => ({ items: inputProps.items, item: inputProps.item, defaultItem: inputProps.defaultItem, onItemChange: inputProps.onItemChange, value: inputProps.value, defaultValue: inputProps.defaultValue, onValueChange: inputProps.onValueChange, shortcuts: inputProps.shortcuts, onComplete: inputProps.onComplete }))
  /* The questionnaire validates on its own; the browser's bubbles would only get in the way. */
  const root = () => usePart(handle, "root", () => ({}), merge(props, {
    novalidate: true,
    onSubmit(event: SubmitEvent & { currentTarget: HTMLFormElement; target: Element }) {
      // Solid yields to a prevented event. A form can still report its validated answers
      // when the author prevents native navigation.
      props.onSubmit?.(event)
      if (event.defaultPrevented) handle.api.completed(event)
    },
  }), "form")
  return (
    <HandleContext value={handle}>
      <style>
        {keyframes}
      </style>
      {root()}
    </HandleContext>
  )
}

/* Roll: each digit is a column of 0 to 9 that slides to its value. */
function Roll(inputProps: { value: number }) {
  return (
    <span class="inline-flex h-[1lh] overflow-hidden align-top tabular-nums">
      <span class="sr-only">{inputProps.value}</span>
      {String(inputProps.value)
        .split("")
        .map((digit) => (
          <span
            aria-hidden="true"
            style={{ "--d": Number(digit) } as JSX.CSSProperties}
            class="flex flex-col [translate:0_calc(var(--d)*-1lh)] transition-[translate] duration-[calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring motion-reduce:transition-none"
          >
            {Array.from({ length: 10 }, (_, d) => (
              <span class="h-[1lh]">
                {d}
              </span>
            ))}
          </span>
        ))}
    </span>
  )
}

/* "Question 2 of 3", the number rolling. A fill drawn with `after:` grows to the share done on a
   spring: give it `after:content-['']` and a surface. */
function QuestionnaireProgress(inputProps: PartProps<"div", StateOf<typeof questionnaire, "progress">>) {
  const props = omit(inputProps, "class", "children")
  return usePart(
    questionnaire,
    "progress",
    () => ({}),
    merge(props, {
      get class() { return withClass(
        cn(
          "after:origin-left after:[scale:var(--questionnaire-progress,0)_1] rtl:after:origin-right",
          "after:transition-[scale] after:duration-[calc(620ms*var(--kf-speed,1))] after:ease-spring motion-reduce:after:transition-none",
        ),
        inputProps.class,
      ) },
      get children() { return inputProps.children ??
        ((state) => (
          <span class="inline-flex">
            Question&nbsp;<Roll value={state.current} />&nbsp;of {state.total}
          </span>
        )) },
    }),
    "div",
  )
}

/* Holds the items in one cell, so the question leaving and the one arriving overlap. */
function QuestionnaireItems(inputProps: PartProps<"div">) {
  const props = omit(inputProps, "class")
  return usePart(questionnaire, "items", () => ({}), merge(props, {  get class() { return withClass("grid min-w-0 [&>*]:[grid-area:1/1]", inputProps.class) } }), "div")
}

/* Direction and Cascade. Outside QuestionnaireItems an inactive item is simply hidden. */
const itemMotion = cn(
  "min-w-0 not-data-active:hidden in-data-[slot=questionnaire-items]:not-data-active:block",
  "transition-[opacity,translate,filter,visibility] duration-[calc(480ms*var(--kf-speed,1))] ease-spring",
  "data-[position=after]:invisible data-[position=after]:translate-x-[calc(2rem*var(--kf-flourish,1))] data-[position=after]:opacity-0 data-[position=after]:blur-[calc(6px*var(--kf-flourish,1))]",
  "data-[position=before]:invisible data-[position=before]:-translate-x-[calc(2rem*var(--kf-flourish,1))] data-[position=before]:opacity-0 data-[position=before]:blur-[calc(6px*var(--kf-flourish,1))]",
  "not-data-active:duration-[calc(220ms*var(--kf-speed,1))] not-data-active:ease-house",
  "rtl:data-[position=after]:-translate-x-[calc(2rem*var(--kf-flourish,1))] rtl:data-[position=before]:translate-x-[calc(2rem*var(--kf-flourish,1))]",
  /* Children rise in one after another on arrival, and leave together. */
  "*:transition-[opacity,translate,filter] *:duration-[calc(460ms*var(--kf-speed,1))] *:ease-spring",
  "data-active:*:[transition-delay:calc(((min(sibling-index(),8)-1)*calc(45ms*var(--kf-speed,1))+calc(70ms*var(--kf-speed,1)))*var(--kf-flourish,1))]",
  "not-data-active:*:translate-y-[calc(0.5rem*var(--kf-flourish,1))] not-data-active:*:opacity-0 not-data-active:*:blur-[calc(4px*var(--kf-flourish,1))] not-data-active:*:duration-[calc(160ms*var(--kf-speed,1))]",
  "motion-reduce:transition-none! motion-reduce:*:transition-none!",
)

/* The item's name, for the parts inside it. The core declares those props as inherited from the
   item (`from: "item"`), but in this adapter version the inheritance didn't reach parts rendered
   with `usePart`, so the name is passed down explicitly. */
const ItemContext = createContext<string | undefined>(undefined)
function useItemName(part: string) {
  const name = useContext(ItemContext)
  if (name === undefined) throw new Error(`${part} must be inside <QuestionnaireItem>.`)
  return name
}

function QuestionnaireItem(inputProps: { name: string } & Omit<PartProps<"fieldset", StateOf<typeof questionnaire, "item">>, "name">) {
  const props = omit(inputProps, "name", "class")
  const item = () => usePart(questionnaire, "item", () => ({ name: inputProps.name }), merge(props, {  get class() { return withClass(itemMotion, inputProps.class) } }), "fieldset")
  return <ItemContext value={inputProps.name}>{item()}</ItemContext>
}

function QuestionnaireTitle(props: PartProps<"legend">) {
  const name = useItemName("QuestionnaireTitle")
  return usePart(questionnaire, "title", () => ({ name }), props, "legend")
}

function QuestionnaireDescription(props: PartProps<"p">) {
  const name = useItemName("QuestionnaireDescription")
  return usePart(questionnaire, "description", () => ({ name }), props, "p")
}

/* The answers: a radio group, or a checkbox group for a `multiple` item, controlled by the
   questionnaire. `groupClassName` styles the group (and its gliding ring). */
function QuestionnaireChoices(inputProps: PartProps<"div", StateOf<typeof questionnaire, "choices">> & {
  /** Classes for the radio or checkbox group inside. */
  groupClassName?: string
}) {
  const props = omit(inputProps, "class", "children", "groupClassName")
  const handle = useQuestionnaire()
  const name = useItemName("QuestionnaireChoices")
  return usePart(
    questionnaire,
    "choices",
    () => ({ name }),
    merge(props, {
      class: inputProps.class,
      children: (state: StateOf<typeof questionnaire, "choices">) => {
        const content = () => renderContent(inputProps.children, state, undefined)
        return state.multiple ? (
          <CheckboxGroup
            name={state.name}
            aria-labelledby={state.labelledBy}
            aria-invalid={state.invalid ? "true" : undefined}
            value={Array.isArray(state.value) ? state.value : []}
            onValueChange={(next, details) => handle.api.answer(state.name, next as string[], details.event)}
            class={inputProps.groupClassName}
          >
            {content()}
          </CheckboxGroup>
        ) : (
          <RadioGroup
            name={state.name}
            aria-labelledby={state.labelledBy}
            aria-invalid={state.invalid ? "true" : undefined}
            value={typeof state.value === "string" ? state.value : null}
            onValueChange={(next, details) => handle.api.answer(state.name, (next as string | null) ?? "", details.event)}
            class={cn(
              /* Glide: the ring anchors to the chosen row rather than the radio. */
              "[&_[data-slot=questionnaire-choice][data-checked]]:[anchor-name:--kf-radio] [&_[data-slot=radio]]:data-checked:[anchor-name:none]",
              inputProps.groupClassName,
            )}
          >
            {content()}
          </RadioGroup>
        )
      },
    }),
    "div",
  )
}

/* The radio or checkbox for the choice around it, with the motion of Keyframery's radio and
   checkbox primitives. Pass your own styled one as the choice's `control` instead. */
function QuestionnaireChoiceControl(inputProps: { value: string; type: "radio" | "checkbox" }) {
  return inputProps.type === "checkbox" ? (
    <Checkbox value={inputProps.value}>
      <CheckboxIndicator />
    </Checkbox>
  ) : (
    <Radio value={inputProps.value}>
      <RadioIndicator />
    </Radio>
  )
}

function QuestionnaireChoiceLabel(props: PartProps<"span">) {
  return usePart(questionnaire, "choice-label", () => ({}), props, "span")
}

/* The choice's key, from `shortcuts`. Renders nothing for a choice without one. */
function QuestionnaireChoiceShortcut(inputProps: { value: string } & Omit<PartProps<"kbd", StateOf<typeof questionnaire, "choice-shortcut">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  const name = useItemName("QuestionnaireChoiceShortcut")
  return usePart(
    questionnaire,
    "choice-shortcut",
    () => ({ value: inputProps.value, name }),
    merge(props, {  class: inputProps.class, get children() { return inputProps.children ?? ((state) => state.shortcut) } }),
    "kbd",
  )
}

/* A fixed answer: a label holding its control, its text and its key. Press: the row gives a little. */
function QuestionnaireChoice(inputProps: { value: string; control?: (state: StateOf<typeof questionnaire, "choice">) => JSX.Element } & Omit<
  PartProps<"label", StateOf<typeof questionnaire, "choice">>,
  "value"
>) {
  const props = omit(inputProps, "value", "control", "class", "children")
  const name = useItemName("QuestionnaireChoice")
  return usePart(
    questionnaire,
    "choice",
    () => ({ value: inputProps.value, name }),
    merge(props, {
      get class() { return withClass(
        "transition-[scale] duration-[calc(240ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.015*var(--kf-flourish,1))] motion-reduce:transition-none!",
        inputProps.class,
      ) },
      children: (state: StateOf<typeof questionnaire, "choice">) => (
        <>
          {inputProps.control ? inputProps.control(state) : <QuestionnaireChoiceControl value={inputProps.value} type={state.type} />}
          <QuestionnaireChoiceLabel>{renderContent(inputProps.children, state, undefined)}</QuestionnaireChoiceLabel>
          <QuestionnaireChoiceShortcut value={inputProps.value} />
        </>
      ),
    }),
    "label",
  )
}

/* A freeform answer: UI SDK's input, controlled by the questionnaire. Typing replaces a chosen
   radio answer; choosing a radio clears the text. For single-answer items. */
function QuestionnaireInput(inputProps: Omit<ComponentProps<typeof Input>, "value" | "defaultValue" | "onValueChange" | "name" | "class"> & {
  class?: string
  /** Classes for the input inside. */
  inputClassName?: string
  /** The input component to render, such as a styled one. Defaults to UI SDK's input. */
  control?: Component<ComponentProps<typeof Input>>
}) {
  const props = omit(inputProps, "class", "inputClassName", "control")
  const Control = inputProps.control ?? Input
  const handle = useQuestionnaire()
  const name = useItemName("QuestionnaireInput")
  return usePart(
    questionnaire,
    "input",
    () => ({ name }),
    {
      class: inputProps.class,
      children: (state: StateOf<typeof questionnaire, "input">) => (
        <Control
          {...props}
          value={state.value}
          aria-invalid={state.invalid ? "true" : undefined}
          onValueChange={(next, details) => handle.api.answer(state.name, next, details.event, "input-change")}
          class={inputProps.inputClassName}
        />
      ),
    },
    "div",
  )
}

/* Shown while the item failed validation; it drops in from under the answers. */
function QuestionnaireError(inputProps: PartProps<"p", StateOf<typeof questionnaire, "error">>) {
  const props = omit(inputProps, "class", "children")
  const name = useItemName("QuestionnaireError")
  return usePart(
    questionnaire,
    "error",
    () => ({ name }),
    merge(props, {
      get class() { return withClass(
        "animate-[kf-questionnaire-error_calc(380ms*var(--kf-speed,1))_var(--ease-spring)_backwards] motion-reduce:animate-none",
        inputProps.class,
      ) },
      get children() { return inputProps.children ?? "Choose an answer to continue." },
    }),
    "p",
  )
}

/* The row for the actions: layout only. */
function QuestionnaireActions(props: PartProps<"div">) {
  return usePart(questionnaire, "actions", () => ({}), props, "div")
}

type ActionProps = PartProps<"span", StateOf<typeof questionnaire, "next">> & {
  /** Props for the button inside. */
  buttonProps?: ComponentProps<typeof Button>
}

/* Each action is a wrapper the questionnaire shows and hides, around a UI SDK button. The button
   keeps its own press; its click reaches the questionnaire as it bubbles. */
function action(slot: "previous" | "skip" | "next" | "submit", label: string) {
  return function QuestionnaireAction(inputProps: ActionProps) {
  const props = omit(inputProps, "class", "children", "buttonProps")
    return usePart(
      questionnaire,
      slot,
      () => ({}),
      merge(props, {
        get class() { return withClass("contents data-hidden:hidden", inputProps.class) },
        get children() { return inputProps.children ?? (
                <Button type={slot === "submit" ? "submit" : "button"} {...inputProps.buttonProps}>
                  {label}
                </Button>
              ) },
      }),
      "span",
    )
  }
}

const QuestionnairePrevious = action("previous", "Previous")
const QuestionnaireSkip = action("skip", "Skip")
const QuestionnaireNext = action("next", "Next")
const QuestionnaireSubmit = action("submit", "Submit")

export {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceControl,
  QuestionnaireChoiceLabel,
  QuestionnaireChoiceShortcut,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
}
export type {
  QuestionnaireAnswer,
  QuestionnaireItemDefinition,
  QuestionnaireItemStatus,
  QuestionnaireValue,
} from "../../../src/components/core/questionnaire"
