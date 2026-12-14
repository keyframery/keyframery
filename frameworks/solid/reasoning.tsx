import { type ComponentProps } from "@solidjs/web"
import { omit, useContext } from "solid-js"
export * from "./lib/reasoning-parts"

/* Theming variables (set on a part or ancestor; absent values preserve the theme):
   --reasoning-ink: Trigger text; default: text-muted-foreground.
   --reasoning-text: Thinking text; default: text-muted-foreground.
   --reasoning-font: Thinking size; default: text-[13px].
   --reasoning-rule: Rule beside the thinking; default: border-border.
   --reasoning-indent: Thinking indent; default: ps-3.5.
   --reasoning-max-height: Tallest the thinking gets before it scrolls; default: max-h-72.
*/

/* Styled reasoning: the animated primitive plus the Keyframery look. A quiet muted trigger that wakes
   on hover; the thinking hangs off a hairline in smaller muted text, rendered with Keyframery's
   markdown, and scrolls once it gets long. */

import { Markdown } from "./markdown"
import {
  Reasoning as ReasoningRoot,
  ReasoningContent as ReasoningContentPrimitive,
  ReasoningContext,
  ReasoningLabel,
  ReasoningTrigger as ReasoningTriggerPrimitive,
  type ReasoningProps,
} from "./lib/reasoning-parts"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

function Reasoning(inputProps: ReasoningProps & SpeedProps) {
  const props = omit(inputProps, "speed", "class")
  return (
    <Speed speed={inputProps.speed}>
      <ReasoningRoot class={withClass("flex w-full min-w-0 flex-col", inputProps.class)} {...props} />
    </Speed>
  )
}

function ReasoningTrigger(inputProps: ComponentProps<typeof ReasoningTriggerPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ReasoningTriggerPrimitive
      class={withClass(
        cn(
          "-mx-1.5 flex h-7 w-fit max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-[7px] px-1.5 text-start text-[13px] leading-none font-medium outline-none select-none",
          "text-[color:var(--reasoning-ink,var(--muted-foreground))] transition-[color,background-color] duration-[calc(150ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
          "hover:text-foreground data-open:text-foreground in-data-streaming:text-foreground",
          "*:data-[slot=reasoning-chevron]:text-muted-foreground/70",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "*:data-[slot=reasoning-label]:truncate *:data-[slot=reasoning-label]:py-px",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* Pass the thinking as a markdown string (it streams with the trigger's `streaming`), or your own content. */
function ReasoningContent(inputProps: ComponentProps<typeof ReasoningContentPrimitive>) {
  const props = omit(inputProps, "class", "children")
  const context = useContext(ReasoningContext)
  const streaming = () => context.streaming
  return (
    <ReasoningContentPrimitive
      class={withClass(
        cn(
          "ms-[3px] min-w-0 border-s border-[color:var(--reasoning-rule,var(--border))]",
          "*:data-[slot=reasoning-scroll]:mt-2 *:data-[slot=reasoning-scroll]:mb-1 *:data-[slot=reasoning-scroll]:max-h-[var(--reasoning-max-height,18rem)] *:data-[slot=reasoning-scroll]:overflow-y-auto *:data-[slot=reasoning-scroll]:overscroll-contain *:data-[slot=reasoning-scroll]:[scrollbar-width:thin]",
          "*:data-[slot=reasoning-scroll]:ps-[var(--reasoning-indent,0.875rem)] *:data-[slot=reasoning-scroll]:text-[length:var(--reasoning-font,13px)] *:data-[slot=reasoning-scroll]:leading-relaxed",
          "*:data-[slot=reasoning-scroll]:text-[color:var(--reasoning-text,var(--muted-foreground))]",
        ),
        inputProps.class,
      )}
      {...props}
    >
      {typeof inputProps.children === "string" ? (
        <Markdown
          streaming={streaming()}
          caret={false}
          class="[--markdown-font:var(--reasoning-font,13px)] [--markdown-gap:0.5rem] [--markdown-ink:var(--reasoning-text,var(--muted-foreground))] [&_[data-slot=markdown-heading]]:text-[1em]! [&_[data-slot=markdown-strong]]:font-medium [&_[data-slot=markdown-strong]]:text-foreground/80"
        >
          {inputProps.children}
        </Markdown>
      ) : (
        inputProps.children
      )}
    </ReasoningContentPrimitive>
  )
}

export { Reasoning, ReasoningContent, ReasoningContext, ReasoningLabel, ReasoningTrigger }
export type { ReasoningProps } from "./lib/reasoning-parts"
