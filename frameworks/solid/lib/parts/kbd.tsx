import { omit, type ComponentProps } from "solid-js"
/* Animated keyboard keys, on UI SDK's core. UI SDK ships no kbd, so the behaviour is defined in
   `../../../../src/components/core/kbd` with `definePrimitive` and rendered here: `Kbd` is a <kbd>, `KbdCombo` a
   row of them for a shortcut. This file adds motion only. Colours, radii, shadows and spacing stay
   yours (style `data-pressed` for the pressed look).

   - Press: a key sinks while `data-pressed` is on it (1px down, a touch smaller) and pops back on
     release with `ease-pop`.
   - In a combo pressed through `pressed`, the keys sink one after another, left to right.
   - `listen` follows the real keyboard: each key sinks while you hold it. */

import { createParts, type PartProps, usePart } from "@ui-sdk/solid/primitive"
import type { StateOf } from "@ui-sdk/core"

import { kbd, kbdCombo, keyLabel } from "../../../../src/components/core/kbd"
import { cn, withClass } from "../utils"

const { Root: KbdRoot } = createParts(kbd, { root: "kbd" })
const { Root: KbdComboRoot } = createParts(kbdCombo, { root: "span", key: "kbd" })

/* Press: sinks fast, pops back with a little overshoot. The shrink scales with --kf-flourish; the 1px
   sink stays. */
const kbdMotion = cn(
  "inline-flex origin-bottom",
  "transition-[translate,scale,box-shadow,background-color] duration-[calc(320ms*var(--kf-speed,1))] ease-pop",
  "data-pressed:translate-y-px data-pressed:scale-[calc(1-0.07*var(--kf-flourish,1))] data-pressed:duration-[calc(90ms*var(--kf-speed,1))] data-pressed:ease-house",
  "motion-reduce:transition-none!",
)

function Kbd(input: ComponentProps<typeof KbdRoot>) {
  const props = omit(input, "class")
  return <KbdRoot class={withClass(kbdMotion, input.class)} {...props} />
}

/* One key of a combo. With no children it shows the key's label: "mod" is ⌘ or Ctrl. */
function KbdComboKey(input: { value: string } & Omit<PartProps<"kbd", StateOf<typeof kbdCombo, "key">>, "value">) {
  const props = omit(input, "value", "class", "children")
  return usePart(
    kbdCombo,
    "key",
    () => ({ value: input.value }),
    { ...props, class: withClass(kbdMotion, input.class), children: input.children ?? ((state) => state.label) },
    "kbd",
  )
}

function KbdCombo(input: Omit<ComponentProps<typeof KbdComboRoot>, "keys"> & {
  /** The keys, in order: names like "mod", "shift", "alt", "enter", "escape", or a character. */
  keys: string[]
  /** Class names for each key. */
  kbdClassName?: string
}) {
  const props = omit(input, "keys", "class", "kbdClassName", "children")
  return (
    <KbdComboRoot
      keys={input.keys}
      class={withClass(
        cn(
          "inline-flex items-center",
          /* In sequence: each key sinks a beat after the one before it; all pop back together.
             The stagger scales with --kf-flourish. */
          "data-pressed:[&>[data-slot=kbd-combo-key]]:[transition-delay:calc((min(sibling-index(),6)-1)*calc(70ms*var(--kf-speed,1))*var(--kf-flourish,1))]",
        ),
        input.class,
      )}
      {...props}
    >
      {input.children ?? input.keys.map((key) => <KbdComboKey value={key} class={input.kbdClassName} />)}
    </KbdComboRoot>
  )
}

export { Kbd, KbdCombo, KbdComboKey, keyLabel }
