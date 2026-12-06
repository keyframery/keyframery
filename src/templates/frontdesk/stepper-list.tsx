"use client"

import type { ComponentProps } from "react"
import {
  StepperConnector, StepperDescription, StepperIndicator, StepperItem, StepperList as List, StepperStep, StepperTitle,
} from "@/components/ui/stepper"
import { cn } from "@/lib/utils"

import { count } from "./format"
import { useLanguage } from "./i18n"

export function StepperList(props: ComponentProps<typeof List>) {
  const language = useLanguage()
  if (language !== "ar" || props.children) return <List {...props} />

  return (
    <List {...props}>
      {({ steps }) => steps.map((step) => (
        <StepperItem key={step.value} value={step.value}>
          <StepperStep value={step.value}>
            <StepperIndicator value={step.value}>
              {({ index, state }) => (
                <>
                  <span className={cn(
                    "tabular-nums transition-[opacity,scale,filter] duration-[calc(260ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none!",
                    (state === "complete" || state === "error") && "scale-[calc(1-0.5*var(--kf-flourish,1))] opacity-0 blur-[calc(2px*var(--kf-flourish,1))]",
                  )}>{count(index + 1, language)}</span>
                  {state === "complete" && (
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
                      <path d="M3.5 8.5 6.5 11.5 12.5 4.75" pathLength={1}
                        className="[stroke-dasharray:1] animate-[kf-stepper-check_calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(120ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards] motion-reduce:animate-none" />
                    </svg>
                  )}
                  {state === "error" && (
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-3.5">
                      <path d="M8 4.5v4.25m0 3.25h.01" />
                    </svg>
                  )}
                </>
              )}
            </StepperIndicator>
            <span className={cn(
              "flex min-w-0 max-w-full flex-col gap-0.5 group-data-last/item:max-w-none",
              "@max-md/stepper:group-data-[orientation=horizontal]/stepper:not-group-data-[state=current]/item:sr-only",
              "group-data-[orientation=vertical]/item:pt-[calc((var(--stepper-size,1.75rem)-18px)/2)]",
            )}>
              <StepperTitle>{step.label}</StepperTitle>{" "}
              {step.description && <StepperDescription className="@max-md/stepper:group-data-[orientation=horizontal]/stepper:hidden">{step.description}</StepperDescription>}
            </span>
          </StepperStep>
          <StepperConnector value={step.value} />
        </StepperItem>
      ))}
    </List>
  )
}
