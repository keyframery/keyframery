import { type ComponentProps } from "@solidjs/web"
import { omit, createSignal, createEffect } from "solid-js"
export * from "./lib/tool-call-parts"

/* Theming variables (set on a part or ancestor; absent values preserve the theme):
   --tool-call-face: Card surface; default: bg-card.
   --tool-call-ink: Title text; default: text-foreground.
   --tool-call-muted: Name, time and labels; default: text-muted-foreground.
   --tool-call-success: Done tick; default: payoff green oklch(0.62 0.16 150).
   --tool-call-error: Failed call; default: text-destructive.
   --tool-call-radius: Card corners; default: rounded-[12px].
   --tool-call-font: Title size; default: text-[13px].
   --tool-call-code-height: Tallest input or output before it scrolls; default: max-h-[220px].
*/

/* Styled tool call: the animated primitive plus the Keyframery look. A quiet card on the card
   surface. The header reads like a line of a trace: the status mark, the title, the tool's name in
   a small mono chip, and the time it took on the right. The body holds the input and the output
   as small JSON code blocks; a failure shows its error in a destructive tint and opens on its own. */

import { Badge } from "./badge"
import { CodeBlock, CodeBlockContent } from "./code-block"
import {
  ToolCall as ToolCallRoot,
  ToolCallContent as ToolCallContentPrimitive,
  ToolCallDuration as ToolCallDurationPrimitive,
  ToolCallIcon as ToolCallIconPrimitive,
  ToolCallLabel as ToolCallLabelPrimitive,
  ToolCallName as ToolCallNamePrimitive,
  ToolCallSection as ToolCallSectionPrimitive,
  ToolCallStatusText as ToolCallStatusTextPrimitive,
  ToolCallTitle as ToolCallTitlePrimitive,
  ToolCallTrigger as ToolCallTriggerPrimitive,
  formatDuration,
  serialize,
  type ToolCallStatus,
} from "./lib/tool-call-parts"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

/* The time since `from`, ticking while `live`. A clock, not an animation. */
function useElapsed(start: () => number | undefined, running: () => boolean) {
  const [now, setNow] = createSignal(Date.now())
  createEffect(() => [start(), running()], ([from, live]) => {
    if (!live || from === undefined) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(timer)
  })
  return () => start() === undefined ? undefined : Math.max(0, now() - start()!)
}

type ToolCallProps = ComponentProps<typeof ToolCallRoot> &
  SpeedProps & {
    /** When the call started (epoch ms): a running call shows the time since. */
    startedAt?: number
  }

/* With no children it renders the whole card from its props; pass parts to compose your own. */
function ToolCall(inputProps: ToolCallProps) {
  const props = omit(inputProps, "speed", "class", "children", "startedAt")
  return (
    <Speed speed={inputProps.speed}>
      <ToolCallRoot
        class={withClass(
          cn(
            "@container w-full min-w-0 overflow-hidden rounded-[var(--tool-call-radius,12px)] bg-[var(--tool-call-face,var(--card))] text-[length:var(--tool-call-font,13px)] text-card-foreground",
            "shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]",
            "has-[[data-slot=collapsible-trigger]:focus-visible]:ring-2 has-[[data-slot=collapsible-trigger]:focus-visible]:ring-ring has-[[data-slot=collapsible-trigger]:focus-visible]:ring-offset-2 has-[[data-slot=collapsible-trigger]:focus-visible]:ring-offset-background",
          ),
          inputProps.class,
        )}
        {...props}
      >
        {inputProps.children ?? <ToolCallCard {...props} startedAt={inputProps.startedAt} />}
      </ToolCallRoot>
    </Speed>
  )
}

/* The card the props describe: header, then input and output (or the error). */
function ToolCallCard(inputProps: Pick<ToolCallProps, "name" | "title" | "status" | "input" | "output" | "error" | "duration" | "startedAt">) {
  const elapsed = useElapsed(() => inputProps.startedAt, () => (inputProps.status ?? "done") === "running")
  const time = () => (inputProps.status ?? "done") === "running" ? formatDuration(elapsed()) : formatDuration(inputProps.duration)
  const hasOutput = () => inputProps.output !== undefined && inputProps.output !== null && inputProps.output !== ""
  return (
    <>
      <ToolCallTrigger>
        <ToolCallIcon />
        <ToolCallTitle>{inputProps.title || inputProps.name}</ToolCallTitle>
        {inputProps.title && inputProps.name && <ToolCallName>{inputProps.name}</ToolCallName>}
        <span class="ms-auto flex shrink-0 items-center gap-2 ps-1">
          {(inputProps.status ?? "done") === "approval" ? (
            <Badge variant="outline"><ToolCallStatusText /></Badge>
          ) : (
            (inputProps.status ?? "done") !== "done" && (inputProps.status ?? "done") !== "running" && <ToolCallStatusText />
          )}
          {(inputProps.status ?? "done") === "running" && <span class="sr-only"><ToolCallStatusText /></span>}
          {time() && ((inputProps.status ?? "done") === "done" || (inputProps.status ?? "done") === "running") && <ToolCallDuration>{time()}</ToolCallDuration>}
        </span>
      </ToolCallTrigger>
      <ToolCallContent>
        {inputProps.input !== undefined && (
          <ToolCallSection kind="input">
            <ToolCallLabel>Input</ToolCallLabel>
            <ToolCallValue value={inputProps.input} />
          </ToolCallSection>
        )}
        {(inputProps.status ?? "done") === "error" && inputProps.error ? (
          <ToolCallSection kind="error">
            <ToolCallLabel>Error</ToolCallLabel>
            <ToolCallError>{inputProps.error}</ToolCallError>
          </ToolCallSection>
        ) : hasOutput() ? (
          <ToolCallSection kind="output">
            <ToolCallLabel>Output</ToolCallLabel>
            <ToolCallValue value={inputProps.output} />
          </ToolCallSection>
        ) : (inputProps.status ?? "done") === "running" || (inputProps.status ?? "done") === "pending" || (inputProps.status ?? "done") === "approval" ? (
          <ToolCallSection kind="output">
            <ToolCallLabel>Output</ToolCallLabel>
            <p class="text-[12.5px] text-[color:var(--tool-call-muted,var(--muted-foreground))]">
              {(inputProps.status ?? "done") === "approval" ? "Waits for your approval." : (inputProps.status ?? "done") === "pending" ? "Not started yet." : "Waiting for the tool…"}
            </p>
          </ToolCallSection>
        ) : null}
      </ToolCallContent>
    </>
  )
}

/* The header row: a full-width button with the chevron at the end. */
function ToolCallTrigger(inputProps: ComponentProps<typeof ToolCallTriggerPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallTriggerPrimitive
      class={withClass(
        cn(
          "flex h-11 w-full min-w-0 cursor-pointer items-center gap-2.5 ps-3 pe-3 text-start outline-none select-none",
          "hover:bg-[color-mix(in_oklab,var(--foreground)_3%,transparent)] active:bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)]",
          "*:data-[slot=tool-call-chevron]:text-[color:var(--tool-call-muted,var(--muted-foreground))]",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* 16px. Done takes the payoff green, a failure the destructive colour. */
function ToolCallIcon(inputProps: ComponentProps<typeof ToolCallIconPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallIconPrimitive
      class={withClass(
        cn(
          "grid size-4 shrink-0 place-items-center text-[color:var(--tool-call-ink,var(--foreground))] [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
          "[&_[data-mark=done]]:text-[color:var(--tool-call-success,oklch(0.62_0.16_150))]",
          "[&_[data-mark=error]]:text-[color:var(--tool-call-error,var(--destructive))]",
          "[&_[data-mark=denied]]:text-[color:var(--tool-call-muted,var(--muted-foreground))] [&_[data-mark=pending]]:text-[color:var(--tool-call-muted,var(--muted-foreground))]",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

function ToolCallTitle(inputProps: ComponentProps<typeof ToolCallTitlePrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallTitlePrimitive
      class={withClass(
        cn(
          "min-w-0 truncate leading-[1.35] font-medium text-[color:var(--tool-call-ink,var(--foreground))]",
          "group-data-[status=pending]/tool-call:text-[color:var(--tool-call-muted,var(--muted-foreground))] group-data-[status=denied]/tool-call:text-[color:var(--tool-call-muted,var(--muted-foreground))]",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* The tool's own name, in a small mono chip. It gives way first when the row is narrow. */
function ToolCallName(inputProps: ComponentProps<typeof ToolCallNamePrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallNamePrimitive
      class={withClass(
        "min-w-0 shrink-[2] truncate rounded-[5px] @max-[24rem]:hidden bg-[color-mix(in_oklab,var(--muted)_80%,transparent)] px-1.5 py-[3px] font-mono text-[11px] leading-none text-[color:var(--tool-call-muted,var(--muted-foreground))]",
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* The status in words; red when it failed. In the card it sits in an outline badge while it waits for a person. */
function ToolCallStatusText(inputProps: ComponentProps<typeof ToolCallStatusTextPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallStatusTextPrimitive
      class={withClass(
        cn(
          "text-[12px] leading-none font-medium whitespace-nowrap text-[color:var(--tool-call-muted,var(--muted-foreground))]",
          "data-[status=error]:text-[color:var(--tool-call-error,var(--destructive))]",
          "in-data-[slot=badge]:text-[length:inherit] in-data-[slot=badge]:text-[color:inherit]",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

function ToolCallDuration(inputProps: ComponentProps<typeof ToolCallDurationPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallDurationPrimitive
      class={withClass("text-[12px] leading-none whitespace-nowrap text-[color:var(--tool-call-muted,var(--muted-foreground))] tabular-nums", inputProps.class)}
      {...props}
    />
  )
}

/* The body sits under a hairline; its sections rise in one after another as it opens. */
function ToolCallContent(inputProps: ComponentProps<typeof ToolCallContentPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallContentPrimitive
      class={withClass(
        cn(
          "min-w-0 shadow-[inset_0_1px_0_rgb(0_0_0/0.06)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]",
          "flex flex-col gap-3 *:first:mt-3 *:last:mb-3",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

function ToolCallSection(inputProps: ComponentProps<typeof ToolCallSectionPrimitive>) {
  const props = omit(inputProps, "class")
  return <ToolCallSectionPrimitive class={withClass("flex min-w-0 flex-col gap-1.5 px-3", inputProps.class)} {...props} />
}

function ToolCallLabel(inputProps: ComponentProps<typeof ToolCallLabelPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ToolCallLabelPrimitive
      class={withClass("text-[11.5px] leading-none font-medium text-[color:var(--tool-call-muted,var(--muted-foreground))]", inputProps.class)}
      {...props}
    />
  )
}

/* A value as a small code block: objects as pretty JSON, strings as they are. */
function ToolCallValue(inputProps: { value: unknown; class?: string }) {
  const code = () => serialize(inputProps.value)
  return (
    <CodeBlock code={code()} language={typeof inputProps.value === "string" ? "text" : "json"} wrap size="sm" class={cn("shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]", inputProps.class)}>
      <CodeBlockContent class="max-h-[var(--tool-call-code-height,220px)]" />
    </CodeBlock>
  )
}

function ToolCallError(inputProps: ComponentProps<"p">) {
  const props = omit(inputProps, "class")
  return (
    <p
      data-slot="tool-call-error"
      class={cn(
        "rounded-[10px] px-3 py-2 text-[12.5px] leading-relaxed text-[color:var(--tool-call-error,var(--destructive))]",
        "bg-[color-mix(in_oklab,var(--tool-call-error,var(--destructive))_7%,transparent)] dark:bg-[color-mix(in_oklab,var(--tool-call-error,var(--destructive))_12%,transparent)]",
        inputProps.class,
      )}
      {...props}
    />
  )
}

export {
  ToolCall,
  ToolCallContent,
  ToolCallDuration,
  ToolCallError,
  ToolCallTrigger,
  ToolCallIcon,
  ToolCallLabel,
  ToolCallName,
  ToolCallSection,
  ToolCallStatusText,
  ToolCallTitle,
  ToolCallValue,
}
export type { ToolCallStatus }
