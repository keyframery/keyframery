import { omit, type ComponentProps } from "solid-js"
export * from "./lib/parts/stepper"

/* Styled stepper: the animated primitive plus the Keyframery look. Round indicators joined by
   hairline connectors that fill in the accent as steps are reached; the current step's indicator is
   a key ringed in the accent, a finished one is filled with a drawn check, an error one turns the
   destructive colour with a mark. Below 28rem wide (a container query) a horizontal stepper keeps
   only the current step's title.

   Theming: set these CSS variables on the stepper or anything around it. Each falls back to the
   theme's own token, so nothing changes until you set one.
     --stepper-accent   finished and current steps, and the filled connector  (default: --primary)
     --stepper-track    the connector before it fills, and upcoming steps' rim  (default: --border)
     --stepper-ink      titles of reached steps                               (default: --foreground)
     --stepper-muted    upcoming titles, numbers and descriptions             (default: --muted-foreground)
     --stepper-error    a step in error                                       (default: --destructive)
     --stepper-size     the indicators' diameter                              (default: 1.75rem) */

import {
  Stepper as StepperPrimitive,
  StepperConnector as StepperConnectorPrimitive,
  StepperDescription as StepperDescriptionPrimitive,
  StepperIndicator as StepperIndicatorPrimitive,
  StepperItem as StepperItemPrimitive,
  StepperList as StepperListPrimitive,
  StepperPanel as StepperPanelPrimitive,
  StepperStep as StepperStepPrimitive,
  StepperTitle as StepperTitlePrimitive,
} from "./lib/parts/stepper"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

function Stepper(input: ComponentProps<typeof StepperPrimitive> & SpeedProps) {
  const props = omit(input, "speed", "class")
  return (
    <Speed speed={input.speed}>
      <StepperPrimitive class={withClass("group/stepper @container/stepper flex w-full min-w-0 flex-col gap-6", input.class)} {...props} />
    </Speed>
  )
}

function StepperItem(input: ComponentProps<typeof StepperItemPrimitive>) {
  const props = omit(input, "class")
  return (
    <StepperItemPrimitive
      class={withClass(
        cn(
          "group/item relative flex min-w-0",
          /* Horizontal: equal columns; the indicator on top with the line running from it to the next
             step, the words underneath. */
          "data-[orientation=horizontal]:flex-1 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:pr-3 data-[orientation=horizontal]:data-last:w-max data-[orientation=horizontal]:data-last:max-w-[40%] data-[orientation=horizontal]:data-last:flex-none data-[orientation=horizontal]:data-last:pr-2",
          /* Vertical: the line hangs under the indicator, down to the next step. */
          "data-[orientation=vertical]:flex-col data-[orientation=vertical]:pb-6 data-[orientation=vertical]:data-last:pb-0",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function StepperStep(input: ComponentProps<typeof StepperStepPrimitive>) {
  const props = omit(input, "class")
  return (
    <StepperStepPrimitive
      class={withClass(
        cn(
          "-m-1 flex min-w-0 shrink-0 items-center gap-3 rounded-[10px] p-1 text-left outline-none select-none",
          "group-data-[orientation=vertical]/item:items-start",
          "group-data-[orientation=horizontal]/item:max-w-full group-data-last/item:max-w-none group-data-[orientation=horizontal]/item:flex-col group-data-[orientation=horizontal]/item:items-start group-data-[orientation=horizontal]/item:gap-2.5",
          "focus-visible:ring-2 focus-visible:ring-ring",
          "data-reachable:cursor-pointer aria-disabled:cursor-default",
          "data-reachable:not-aria-[current=step]:hover:[&_[data-slot=stepper-indicator]]:shadow-[inset_0_0_0_1.5px_var(--stepper-accent,var(--primary))]",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function StepperIndicator(input: ComponentProps<typeof StepperIndicatorPrimitive>) {
  const props = omit(input, "class")
  return (
    <StepperIndicatorPrimitive
      class={withClass(
        cn(
          "size-[var(--stepper-size,1.75rem)] shrink-0 rounded-full text-[12px] leading-none font-medium",
          /* Upcoming: a quiet rim. */
          "bg-background text-[color:var(--stepper-muted,var(--muted-foreground))] shadow-[inset_0_0_0_1px_var(--stepper-track,var(--border))] dark:bg-transparent",
          /* Current: a key ringed in the accent, popping a touch larger (the pop scales with --kf-flourish). */
          "data-[state=current]:scale-[calc(1+0.05*var(--kf-flourish,1))] data-[state=current]:text-[color:var(--stepper-ink,var(--foreground))] data-[state=current]:shadow-[inset_0_0_0_1.5px_var(--stepper-accent,var(--primary)),0_0_0_4px_color-mix(in_oklab,var(--stepper-accent,var(--primary))_12%,transparent)]",
          /* Complete: filled, with the check. */
          "data-[state=complete]:bg-[var(--stepper-accent,var(--primary))] data-[state=complete]:text-primary-foreground data-[state=complete]:shadow-none",
          /* Error. */
          "data-[state=error]:bg-[color-mix(in_oklab,var(--stepper-error,var(--destructive))_12%,transparent)] data-[state=error]:text-[color:var(--stepper-error,var(--destructive))] data-[state=error]:shadow-[inset_0_0_0_1.5px_var(--stepper-error,var(--destructive))]",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function StepperTitle(input: ComponentProps<typeof StepperTitlePrimitive>) {
  const props = omit(input, "class")
  return (
    <StepperTitlePrimitive
      class={withClass(
        cn(
          "truncate text-[13px] leading-[1.35] font-medium @max-md/stepper:overflow-visible @max-md/stepper:text-clip text-[color:var(--stepper-ink,var(--foreground))] transition-colors duration-[calc(200ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
          "group-data-[state=upcoming]/item:text-[color:var(--stepper-muted,var(--muted-foreground))] group-data-[state=error]/item:text-[color:var(--stepper-error,var(--destructive))]",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function StepperDescription(input: ComponentProps<typeof StepperDescriptionPrimitive>) {
  const props = omit(input, "class")
  return (
    <StepperDescriptionPrimitive
      class={withClass("truncate text-[12px] leading-[1.35] text-[color:var(--stepper-muted,var(--muted-foreground))]", input.class)}
      {...props}
    />
  )
}

function StepperConnector(input: ComponentProps<typeof StepperConnectorPrimitive>) {
  const props = omit(input, "class")
  return (
    <StepperConnectorPrimitive
      class={withClass(
        cn(
          "rounded-full bg-[var(--stepper-track,var(--border))] after:rounded-full after:bg-[var(--stepper-accent,var(--primary))]",
          "data-[orientation=horizontal]:absolute data-[orientation=horizontal]:top-[calc(var(--stepper-size,1.75rem)/2-0.75px)] data-[orientation=horizontal]:right-[10px] data-[orientation=horizontal]:left-[calc(var(--stepper-size,1.75rem)+10px)] @max-md/stepper:data-[orientation=horizontal]:right-[4px] @max-md/stepper:data-[orientation=horizontal]:left-[calc(var(--stepper-size,1.75rem)+4px)] data-[orientation=horizontal]:h-[1.5px]",
          "data-[orientation=vertical]:absolute data-[orientation=vertical]:top-[calc(var(--stepper-size,1.75rem)+6px)] data-[orientation=vertical]:bottom-[6px] data-[orientation=vertical]:left-[calc(var(--stepper-size,1.75rem)/2-0.75px)] data-[orientation=vertical]:w-[1.5px]",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

/* The steps from `steps`, with titles and descriptions. Pass children to lay them out yourself. */
function StepperList(input: ComponentProps<typeof StepperListPrimitive>) {
  const props = omit(input, "class", "children")
  return (
    <StepperListPrimitive
      class={withClass(
        cn("flex w-full min-w-0 data-[orientation=horizontal]:items-start data-[orientation=vertical]:flex-col"),
        input.class,
      )}
      {...props}
    >
      {input.children ??
        ((state) =>
          state.steps.map((step) => (
            <StepperItem value={step.value}>
              <StepperStep value={step.value}>
                <StepperIndicator value={step.value} />
                <span
                  class={cn(
                    "flex min-w-0 max-w-full flex-col gap-0.5 group-data-last/item:max-w-none",
                    /* Narrow and horizontal: only the current step keeps its words. */
                    "@max-md/stepper:group-data-[orientation=horizontal]/stepper:not-group-data-[state=current]/item:sr-only",
                    "group-data-[orientation=vertical]/item:pt-[calc((var(--stepper-size,1.75rem)-18px)/2)]",
                  )}
                >
                  <StepperTitle>{step.label}</StepperTitle>{" "}
                  {step.description && (
                    <StepperDescription class="@max-md/stepper:group-data-[orientation=horizontal]/stepper:hidden">{step.description}</StepperDescription>
                  )}
                </span>
              </StepperStep>
              <StepperConnector value={step.value} />
            </StepperItem>
          )))}
    </StepperListPrimitive>
  )
}

function StepperPanel(input: ComponentProps<typeof StepperPanelPrimitive>) {
  const props = omit(input, "class")
  return <StepperPanelPrimitive class={withClass("min-w-0 outline-none", input.class)} {...props} />
}

export { Stepper, StepperConnector, StepperDescription, StepperIndicator, StepperItem, StepperList, StepperPanel, StepperStep, StepperTitle }
