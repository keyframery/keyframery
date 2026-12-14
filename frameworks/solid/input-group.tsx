import { omit, type ComponentProps } from "solid-js"
export * from "./lib/parts/input-group"

/* Theming variables (set on a part or ancestor; absent values preserve the theme):
   --input-group-face: Field surface; default: bg-background.
   --input-group-ink: Field text; default: text-foreground.
   --input-group-muted: Addon text; default: text-muted-foreground.
   --input-group-radius: Field corners; default: rounded-[10px].
   --input-group-font: Input size; default: text-[13px].
   --input-group-height: Input height; default: h-9.
   --input-group-inset-x: Side padding; default: px-3.
*/

/* Styled input group: the animated primitive plus the Keyframery look. The group is the field: the
   hairline, the ring and the background belong to it, and the Keyframery Input or Textarea inside gives
   up its own. Addons sit on either side of an input, or above and below a textarea. */

import {
  InputGroup as InputGroupPrimitive,
  InputGroupAddon as InputGroupAddonPrimitive,
  InputGroupCount as InputGroupCountPrimitive,
  InputGroupText as InputGroupTextPrimitive,
} from "./lib/parts/input-group"
import { Button } from "./button"
import { Input } from "./input"
import { Textarea } from "./textarea"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

/* UI SDK accepts a class name or a function of state; keep both working. */

function InputGroup(input: ComponentProps<typeof InputGroupPrimitive> & SpeedProps) {
  const props = omit(input, "speed", "class")
  return (
    <Speed speed={input.speed}>
      <InputGroupPrimitive
        class={withClass(
          cn(
            "flex min-h-9 w-full min-w-0 items-center rounded-[var(--input-group-radius,10px)] bg-[var(--input-group-face,var(--background))] text-[length:var(--input-group-font,13px)] text-[color:var(--input-group-ink,var(--foreground))]",
            "has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-end]]:flex-col data-multiline:flex-col",
            "outline-0 outline-ring data-focus-visible:outline-[3px] data-focus-visible:outline-ring/30",
            "[--field-line:rgb(0_0_0/0.09)] dark:[--field-line:rgb(255_255_255/0.1)]",
            "shadow-[0_0_0_1px_var(--field-line),0_1px_2px_rgb(0_0_0/0.05)] dark:shadow-[0_0_0_1px_var(--field-line)]",
            "hover:[--field-line:rgb(0_0_0/0.16)] dark:hover:[--field-line:rgb(255_255_255/0.18)]",
            "data-focus-visible:[--field-line:var(--ring)] dark:data-focus-visible:[--field-line:var(--ring)]",
            "data-invalid:outline-destructive data-invalid:data-focus-visible:outline-destructive/30 data-invalid:[--field-line:var(--destructive)] dark:data-invalid:[--field-line:var(--destructive)]",
            "data-disabled:cursor-not-allowed data-disabled:bg-muted data-disabled:[--field-line:rgb(0_0_0/0.06)] dark:data-disabled:[--field-line:rgb(255_255_255/0.06)]",
            /* The control gives up its own field look to the group. */
            "*:data-[slot=input]:h-[var(--input-group-height,2.25rem)] *:data-[slot=input]:flex-1 *:data-[slot=input]:self-stretch *:data-[slot=input]:rounded-none! *:data-[slot=input]:bg-transparent! *:data-[slot=input]:[box-shadow:none]! *:data-[slot=input]:outline-0!",
            "*:data-[slot=textarea]:w-full *:data-[slot=textarea]:min-h-[64px] *:data-[slot=textarea]:rounded-none! *:data-[slot=textarea]:bg-transparent! *:data-[slot=textarea]:py-2.5 *:data-[slot=textarea]:[box-shadow:none]! *:data-[slot=textarea]:outline-0!",
            "has-[>[data-align=inline-start]]:*:data-[slot=input]:ps-1.5 has-[>[data-align=inline-end]]:*:data-[slot=input]:pe-1.5",
            "has-[>[data-align=block-start]]:*:data-[slot=textarea]:pt-1 has-[>[data-align=block-end]]:*:data-[slot=textarea]:pb-1",
          ),
          input.class,
        )}
        {...props}
      />
    </Speed>
  )
}

function InputGroupAddon(input: ComponentProps<typeof InputGroupAddonPrimitive>) {
  const props = omit(input, "class")
  return (
    <InputGroupAddonPrimitive
      class={withClass(
        cn(
          "flex shrink-0 cursor-text items-center gap-2 text-[length:var(--input-group-font,13px)] leading-none text-[color:var(--input-group-muted,var(--muted-foreground))] select-none",
          "[&>svg]:size-4 [&>svg]:shrink-0 group-data-focused/input-group:[&>svg]:text-[color:var(--input-group-ink,var(--foreground))]",
          "group-data-disabled/input-group:opacity-50",
          "data-[align=inline-start]:ps-3 data-[align=inline-start]:has-[>button]:ps-1.5",
          "data-[align=inline-end]:pe-3 data-[align=inline-end]:has-[>button]:pe-1.5",
          "data-[align=block-start]:w-full data-[align=block-start]:px-[var(--input-group-inset-x,0.75rem)] data-[align=block-start]:pt-2.5",
          "data-[align=block-end]:w-full data-[align=block-end]:px-[var(--input-group-inset-x,0.75rem)] data-[align=block-end]:pb-2.5 data-[align=block-end]:has-[>button]:pe-2 data-[align=block-end]:has-[>button]:pb-2",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function InputGroupText(input: ComponentProps<typeof InputGroupTextPrimitive>) {
  const props = omit(input, "class")
  return (
    <InputGroupTextPrimitive
      class={withClass("inline-flex items-center gap-1.5 whitespace-nowrap text-[color:var(--input-group-muted,var(--muted-foreground))] [&_svg]:size-4", input.class)}
      {...props}
    />
  )
}

function InputGroupCount(input: ComponentProps<typeof InputGroupCountPrimitive>) {
  const props = omit(input, "class")
  return (
    <InputGroupCountPrimitive
      class={withClass(
        cn(
          "text-[12px] leading-4 text-[color:var(--input-group-muted,var(--muted-foreground))]",
          "[transition:color_calc(150ms*var(--kf-speed,1))_var(--ease-house)] data-near-limit:text-destructive motion-reduce:[transition:none]",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

/* Keyframery's Input, for a group. */
function InputGroupInput(input: ComponentProps<typeof Input>) {
  const props = omit(input, "class")
  return <Input class={withClass("min-w-0 text-[length:var(--input-group-font,var(--input-font,13px))] text-[color:var(--input-group-ink,var(--input-ink,var(--foreground)))]", input.class)} {...props} />
}

/* Keyframery's Textarea, for a group. It still grows with its text. */
function InputGroupTextarea(input: ComponentProps<typeof Textarea>) {
  const props = omit(input, "class")
  return <Textarea class={withClass("resize-none text-[length:var(--input-group-font,var(--textarea-font,13px))] text-[color:var(--input-group-ink,var(--textarea-ink,var(--foreground)))]", input.class)} {...props} />
}

type InputGroupButtonSize = "xs" | "sm" | "icon-xs" | "icon-sm"

const buttonSizes: Record<InputGroupButtonSize, { size: "sm" | "icon-sm"; class: string }> = {
  xs: { size: "sm", class: "h-6 rounded-[7px] px-2 text-[12px]" },
  sm: { size: "sm", class: "" },
  "icon-xs": { size: "icon-sm", class: "size-6 rounded-[7px]" },
  "icon-sm": { size: "icon-sm", class: "" },
}

/* Keyframery's Button, sized for a group: `xs` (24px) by default, ghost unless you pick a variant. */
function InputGroupButton(input: Omit<ComponentProps<typeof Button>, "size"> & { size?: InputGroupButtonSize }) {
  const props = omit(input, "size", "variant", "class", "type")
  return (
    <Button
      type={(input.type ?? "button")}
      variant={(input.variant ?? "ghost")}
      size={buttonSizes[(input.size ?? "xs")].size}
      data-size={(input.size ?? "xs")}
      class={withClass(buttonSizes[(input.size ?? "xs")].class, input.class)}
      {...props}
    />
  )
}

export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupCount, InputGroupInput, InputGroupText, InputGroupTextarea }
