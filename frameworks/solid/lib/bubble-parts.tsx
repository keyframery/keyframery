import { aiClasses, aiRef } from "./ai-motion"
import { type ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
/* Animated chat bubbles, on UI SDK's core. UI SDK ships no bubble, so the behaviour is defined in
   `../../../src/components/core/bubble` with `definePrimitive` and rendered here. This file adds motion only.
   Colours, radii, shadows and spacing stay yours (style `data-variant` and `data-align`).

   - Pop: a new bubble grows out of its tail corner (bottom start for the other person, bottom end
     for you) from 60%, with a blur that clears, settling with `ease-pop`. Bubbles in a group
     arrive one after another.
   - Reactions pop a beat later, from the edge they hang on.
   - A bubble whose content is a button or a link presses in.
   - Flourish: the growth from below 95%, the blur, the stagger, the reactions' late beat and the press
     scale with --kf-flourish; at 0 a bubble fades in with a small scale. */

import { createParts } from "@ui-sdk/solid/primitive"

import { bubble, bubbleGroup } from "../../../src/components/core/bubble"
import { cn, withClass } from "./utils"

const { Root: BubbleRoot, Content: BubbleContentPart, Reactions: BubbleReactionsPart } = createParts(bubble, {
  root: "div",
  content: "div",
  reactions: "div",
})
const { Root: BubbleGroupRoot } = createParts(bubbleGroup, { root: "div" })

function BubbleGroup(inputProps: ComponentProps<typeof BubbleGroupRoot>) {
  const props = omit(inputProps, "class")
  return (
    <BubbleGroupRoot
      class={withClass(/* In a group, each bubble arrives a beat after the one above it. */
        "*:data-[slot=bubble]:[transition-delay:calc((min(sibling-index(),6)-1)*90ms*var(--kf-speed,1)*var(--kf-flourish,1))]", inputProps.class)}
      {...props}
    />
  )
}

/* Pop. Only scale, translate, opacity and filter transition, so the delay never slows anything else. */
function Bubble(inputProps: ComponentProps<typeof BubbleRoot>) {
  const props = omit(inputProps, "ref", "class")
  return (
    <BubbleRoot
      class={withClass(
        cn(
          "group/bubble origin-bottom-left rtl:origin-bottom-right data-[align=end]:origin-bottom-right rtl:data-[align=end]:origin-bottom-left",
          aiClasses["bubble"],
        ),
        inputProps.class,
      )}
      {...props}
      ref={aiRef("bubble", inputProps.ref)}
    />
  )
}

/* Press, for a bubble that is a button or a link (`render={<button />}`). */
function BubbleContent(inputProps: ComponentProps<typeof BubbleContentPart>) {
  const props = omit(inputProps, "class")
  return (
    <BubbleContentPart
      class={withClass(
        cn(
          "[button&,a&]:transition-[scale] [button&,a&]:duration-[calc(200ms*var(--kf-speed,1))] [button&,a&]:ease-pop [button&,a&]:active:scale-[calc(1-0.03*var(--kf-flourish,1))]",
          "motion-reduce:transition-none!",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* Pops in a beat after its bubble, from the edge it hangs on. */
function BubbleReactions(inputProps: ComponentProps<typeof BubbleReactionsPart>) {
  const props = omit(inputProps, "class")
  return (
    <BubbleReactionsPart
      class={withClass(
        cn(
          "data-[side=bottom]:origin-top data-[side=top]:origin-bottom",
          "transition-[scale,opacity,filter] duration-[calc(480ms*var(--kf-speed,1))] ease-pop delay-[calc(260ms*var(--kf-speed,1)*var(--kf-flourish,1))]",
          "data-starting-style:scale-[calc(0.95-0.55*var(--kf-flourish,1))] data-starting-style:opacity-0 data-starting-style:blur-[calc(3px*var(--kf-flourish,1))] data-starting-style:transition-none",
          "motion-reduce:transition-none!",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

export { Bubble, BubbleContent, BubbleGroup, BubbleReactions }
