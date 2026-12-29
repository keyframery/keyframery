"use client"

export * from "@/components/primitives/checkbox"

/* Theming: set on a part or its ancestor; unset variables preserve the original theme.
   --checkbox-size: Checkbox size (default: 18px).
   --checkbox-radius: Box corners (default: 5px).
   --checkbox-face: Unchecked box surface (default: --background; dark --accent 40%).
   --checkbox-accent: Checked box surface and hover mix (default: --primary).
   --checkbox-ink: Check and dash (default: --primary-foreground).
   --checkbox-gap: Group spacing (default: 0.625rem).
 */

/* Styled checkbox: the animated primitive plus the Keyframery look. */

import * as React from "react"

import {
  Checkbox as CheckboxPrimitive,
  CheckboxGroup as CheckboxGroupPrimitive,
  CheckboxIndicator as CheckboxIndicatorPrimitive,
} from "@/components/primitives/checkbox"
import { Speed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

/* UI SDK accepts a class name or a function of state; keep both working. */
function withClass<S>(base: string, className: string | ((state: S) => string | undefined) | undefined) {
  return typeof className === "function" ? (state: S) => cn(base, className(state)) : cn(base, className)
}

function Checkbox({
  speed,
  className,
  children,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive> & SpeedProps) {
  return (
    <Speed speed={speed}>
      <CheckboxPrimitive
        className={withClass(
          cn(
            "relative inline-grid size-[var(--checkbox-size,18px)] shrink-0 cursor-pointer place-items-center rounded-[var(--checkbox-radius,5px)] outline-none select-none",
            /* Unchecked: a small field. The primary key is the indicator, which pops in on top. */
            "bg-[var(--checkbox-face,var(--background))] shadow-[0_0_0_1px_rgb(0_0_0/0.14),0_1px_2px_rgb(0_0_0/0.05)]",
            "dark:bg-[var(--checkbox-face,color-mix(in_oklab,var(--accent)_40%,transparent))] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14)]",
            "not-data-disabled:not-data-readonly:hover:shadow-[0_0_0_1px_rgb(0_0_0/0.24),0_1px_2px_rgb(0_0_0/0.06)]",
            "dark:not-data-disabled:not-data-readonly:hover:shadow-[0_0_0_1px_rgb(255_255_255/0.24)]",
            "transition-[box-shadow,scale] motion-reduce:transition-none!",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "data-disabled:cursor-not-allowed data-disabled:opacity-50 data-readonly:cursor-default",
          ),
          className,
        )}
        {...props}
      >
        {children ?? <CheckboxIndicator />}
      </CheckboxPrimitive>
    </Speed>
  )
}

/* The primary key with a check, or a dash while mixed. A new mark mounts each time the state
   changes, so going from mixed to checked draws the check too. */
function CheckboxIndicator({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CheckboxIndicatorPrimitive>) {
  return (
    <CheckboxIndicatorPrimitive
      aria-hidden
      className={withClass(
        cn(
          "pointer-events-none absolute inset-0 grid place-items-center rounded-[inherit] [--kf-dash:1] [&_svg]:size-3",
          "bg-[var(--checkbox-accent,var(--primary))] text-[color:var(--checkbox-ink,var(--primary-foreground))] shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.25)]",
          "dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_1px_2px_rgb(0_0_0/0.5)]",
          "[[data-slot=checkbox]:not([data-disabled]):not([data-readonly]):hover>&]:bg-[color-mix(in_oklab,var(--checkbox-accent,var(--primary)),var(--background)_10%)]",
        ),
        className,
      )}
      {...props}
    >
      {children ??
        ((state: { indeterminate: boolean }) => (
          <svg
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {state.indeterminate ? (
              <path key="dash" d="M3 6h6" pathLength={1} />
            ) : (
              <path key="check" d="M2.75 6.25 5 8.5l4.25-5" pathLength={1} />
            )}
          </svg>
        ))}
    </CheckboxIndicatorPrimitive>
  )
}

function CheckboxGroup<T extends string = string>({
  speed,
  className,
  ...props
}: React.ComponentProps<typeof CheckboxGroupPrimitive<T>> & SpeedProps) {
  return (
    <Speed speed={speed}>
      <CheckboxGroupPrimitive<T> className={withClass("flex flex-col gap-[var(--checkbox-gap,0.625rem)]", className)} {...props} />
    </Speed>
  )
}

export { Checkbox, CheckboxGroup, CheckboxIndicator }

/* UI SDK's helpers for this component, passed through. */
export { createCheckboxController, createCheckboxGroupController } from "@/components/primitives/checkbox"
