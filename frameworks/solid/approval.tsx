import { type JSX, type ComponentProps } from "@solidjs/web"
import { omit, createEffect, createUniqueId } from "solid-js"
export * from "./lib/approval-parts"

/* Theming variables (set on a part or ancestor; absent values preserve the theme):
   --approval-face: Card surface; default: bg-card.
   --approval-accent: Risk accent (icon tile, risk label); default: muted-foreground (low), foreground (medium), destructive (high).
   --approval-success: Approved answer; default: payoff green oklch(0.62 0.16 150).
   --approval-radius: Card corners; default: rounded-[14px].
   --approval-font: Description size; default: text-[13px].
   --approval-title-font: Title size; default: text-[14px].
   --approval-inset: Card padding; default: 14px.
*/

/* Styled approval: the animated primitive plus the Keyframery look. A card on the card surface: a
   shield tile tinted by the risk, the title, what the agent would press, and a footer band with
   "Always allow", Deny and Approve (Keyframery's checkbox and buttons, hidden from agents). High
   risk turns the accent destructive, styles Approve as destructive and gives Deny the default
   focus. Once answered the card closes to its header and the answer sits where the risk was. */

import { Badge } from "./badge"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Textarea } from "./textarea"
import {
  Approval as ApprovalRoot,
  ApprovalActions as ApprovalActionsPrimitive,
  ApprovalBody as ApprovalBodyPrimitive,
  ApprovalDescription as ApprovalDescriptionPrimitive,
  ApprovalDetails as ApprovalDetailsPrimitive,
  ApprovalIcon as ApprovalIconPrimitive,
  ApprovalReveal,
  ApprovalRisk as ApprovalRiskPrimitive,
  ApprovalSummary as ApprovalSummaryPrimitive,
  ApprovalTarget as ApprovalTargetPrimitive,
  ApprovalTitle as ApprovalTitlePrimitive,
  useApproval,
  type ApprovalRequest,
  type ApprovalRiskLevel,
  type ApprovalStatus,
} from "./lib/approval-parts"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

const riskWords: Record<ApprovalRiskLevel, string> = { low: "Low risk", medium: "Medium risk", high: "High risk" }

type ApprovalProps = Omit<ComponentProps<typeof ApprovalRoot>, "title" | "children" | "autoFocus"> &
  SpeedProps & {
    /** What the agent wants to do, like "Issue a refund". */
    title?: JSX.Element
    /** A sentence on what it changes, like "£84.00 back to Priya Shah's Visa ending 4242". */
    description?: JSX.Element
    /** The control it would use, like "Press “Refund order #1048”". */
    target?: JSX.Element
    /** Show "Always allow this action". */
    allowAlways?: boolean
    /** Focus the default button when the card arrives, or pass "deny" to always focus Deny. */
    autoFocus?: boolean | "deny"
    /** An extra control at the start of the action row. */
    leadingAction?: JSX.Element
    /** A request from `createApprovals()`: binds title, description, target, risk, status and the answer. */
    request?: ApprovalRequest
    /** Details shown above the buttons: a diff, the arguments, a summary. */
    children?: JSX.Element
  }

/* With no `children` it shows title, description and target; `children` adds details (a diff, the
   arguments) above the buttons. */
function Approval(inputProps: ApprovalProps) {
  const props = omit(inputProps, "speed", "class", "title", "description", "target", "risk", "status", "onApprove", "onDeny", "allowAlways", "autoFocus", "leadingAction", "request", "resolvedAt", "children")
  const bound = () => inputProps.request
    ? {
        title: inputProps.title ?? inputProps.request.title,
        description: inputProps.description ?? inputProps.request.description,
        target: inputProps.target ?? inputProps.request.target,
        risk: inputProps.risk ?? inputProps.request.risk,
        status: inputProps.status ?? inputProps.request.status,
        resolvedAt: inputProps.resolvedAt ?? inputProps.request.resolvedAt,
        onApprove: (details: { always: boolean }) => {
          inputProps.onApprove?.(details)
          inputProps.request?.approve({ always: details.always })
        },
        onDeny: (reason: string | undefined) => {
          inputProps.onDeny?.(reason)
          inputProps.request?.deny(reason)
        },
      }
    : { title: inputProps.title, description: inputProps.description, target: inputProps.target, risk: inputProps.risk, status: inputProps.status, resolvedAt: inputProps.resolvedAt, onApprove: inputProps.onApprove, onDeny: inputProps.onDeny }
  return (
    <Speed speed={inputProps.speed}>
      <ApprovalRoot
        risk={bound().risk}
        status={bound().status}
        resolvedAt={bound().resolvedAt}
        onApprove={bound().onApprove}
        onDeny={bound().onDeny}
        class={withClass(
          cn(
            "@container w-full min-w-0 overflow-hidden rounded-[var(--approval-radius,14px)] bg-[var(--approval-face,var(--card))] text-card-foreground",
            "shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_8px_24px_-12px_rgb(0_0_0/0.7)]",
            "[--approval-tone:var(--approval-accent,var(--foreground))] data-[risk=low]:[--approval-tone:var(--approval-accent,var(--muted-foreground))] data-[risk=high]:[--approval-tone:var(--approval-accent,var(--destructive))]",
            "[--approval-pad:var(--approval-inset,14px)]",
          ),
          inputProps.class,
        )}
        {...props}
      >
        <div class="flex min-w-0 items-start gap-3 p-[var(--approval-pad)]">
          <ApprovalIcon />
          <div class="flex min-w-0 flex-1 items-center gap-3 self-center">
            <ApprovalTitle class="flex-1">{bound().title}</ApprovalTitle>
            <span class="grid shrink-0 justify-items-end *:col-start-1 *:row-start-1">
              <ApprovalRisk />
              <ApprovalSummary />
            </span>
          </div>
        </div>
        <ApprovalBody>
          {(bound().description || bound().target || inputProps.children) && (
            <div class="-mt-1.5 flex min-w-0 flex-col gap-2.5 ps-[calc(var(--approval-pad)+2.75rem)] @max-[24rem]:ps-[var(--approval-pad)] @max-[24rem]:mt-0 pe-[var(--approval-pad)] pb-[var(--approval-pad)]">
              {bound().description && <ApprovalDescription>{bound().description}</ApprovalDescription>}
              {bound().target && <ApprovalTarget>{bound().target}</ApprovalTarget>}
              {inputProps.children && <ApprovalDetails>{inputProps.children}</ApprovalDetails>}
            </div>
          )}
          <ApprovalActions allowAlways={(inputProps.allowAlways ?? false)} autoFocus={(inputProps.autoFocus ?? false)} leadingAction={inputProps.leadingAction} />
        </ApprovalBody>
      </ApprovalRoot>
    </Speed>
  )
}

/* A shield in a tile tinted by the risk. */
function ApprovalIcon(inputProps: ComponentProps<typeof ApprovalIconPrimitive>) {
  const props = omit(inputProps, "class", "children")
  return (
    <ApprovalIconPrimitive
      class={withClass(
        cn(
          "grid size-8 shrink-0 place-items-center rounded-[9px] text-[color:var(--approval-tone)] [&_svg]:size-4",
          "bg-[color-mix(in_oklab,var(--approval-tone)_9%,transparent)] dark:bg-[color-mix(in_oklab,var(--approval-tone)_16%,transparent)]",
          "transition-[color,background-color] duration-[calc(240ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
          "group-data-resolved/approval:bg-muted group-data-resolved/approval:text-muted-foreground",
        ),
        inputProps.class,
      )}
      {...props}
    >
      {inputProps.children ?? (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 1.75 13 3.6v3.9c0 3.05-2.15 5.25-5 6.75-2.85-1.5-5-3.7-5-6.75V3.6Z" />
          <path d="M8 5.5v2.75M8 10.5v.01" />
        </svg>
      )}
    </ApprovalIconPrimitive>
  )
}

function ApprovalTitle(inputProps: ComponentProps<typeof ApprovalTitlePrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ApprovalTitlePrimitive
      class={withClass(
        "min-w-0 truncate text-[length:var(--approval-title-font,14px)] leading-[1.35] font-semibold tracking-tight text-foreground",
        inputProps.class,
      )}
      {...props}
    />
  )
}

function ApprovalDescription(inputProps: ComponentProps<typeof ApprovalDescriptionPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ApprovalDescriptionPrimitive
      class={withClass("text-[length:var(--approval-font,13px)] leading-relaxed text-muted-foreground", inputProps.class)}
      {...props}
    />
  )
}

/* What the agent would press: a quiet chip with a pointer, so it reads as a control, not prose. */
function ApprovalTarget(inputProps: Omit<ComponentProps<typeof ApprovalTargetPrimitive>, "children"> & { children?: JSX.Element }) {
  const props = omit(inputProps, "class", "children")
  return (
    <ApprovalTargetPrimitive
      class={withClass(
        "inline-flex h-7 w-fit max-w-full min-w-0 items-center gap-1.5 rounded-[8px] bg-muted px-2.5 text-[12.5px] leading-none font-medium text-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.04)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.05)]",
        inputProps.class,
      )}
      {...props}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3.5 shrink-0 text-muted-foreground">
        <path d="m3.5 3.5 3.25 9 1.4-3.85 3.85-1.4Z M8.9 8.9l3.6 3.6" />
      </svg>
      <span class="min-w-0 truncate">{inputProps.children}</span>
    </ApprovalTargetPrimitive>
  )
}

function ApprovalDetails(inputProps: ComponentProps<typeof ApprovalDetailsPrimitive>) {
  const props = omit(inputProps, "class")
  return <ApprovalDetailsPrimitive class={withClass("min-w-0 text-[12.5px] text-muted-foreground", inputProps.class)} {...props} />
}

/* The risk as a small badge; destructive at high risk. */
function ApprovalRisk(inputProps: ComponentProps<typeof ApprovalRiskPrimitive>) {
  const props = omit(inputProps, "class", "children")
  return (
    <ApprovalRiskPrimitive class={withClass("inline-flex", inputProps.class)} {...props}>
      {(state) => (
        <Badge variant={state.risk === "high" ? "destructive" : "outline"} class="[--badge-ink:var(--approval-accent)]">
          {typeof inputProps.children === "function" ? inputProps.children(state) : (inputProps.children ?? riskWords[state.risk])}
        </Badge>
      )}
    </ApprovalRiskPrimitive>
  )
}

/* "Approved · 2s ago" in the payoff green, or "Denied" in muted ink. */
function ApprovalSummary(inputProps: ComponentProps<typeof ApprovalSummaryPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <ApprovalSummaryPrimitive
      class={withClass(
        cn(
          "flex h-5 items-center gap-1 text-[12.5px] leading-none font-medium whitespace-nowrap [&_[data-slot=approval-mark]]:size-3.5",
          "data-[status=approved]:text-[color:var(--approval-success,color-mix(in_oklch,oklch(0.62_0.16_150)_85%,var(--foreground)))] dark:data-[status=approved]:text-[color:var(--approval-success,oklch(0.62_0.16_150))]",
          "data-[status=denied]:text-muted-foreground [&_[data-slot=approval-ago]]:font-normal [&_[data-slot=approval-ago]]:text-muted-foreground",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* The body: details and buttons. Closes once the card is answered. */
const ApprovalBody = ApprovalBodyPrimitive

/* The footer band: "Always allow" on the left, Deny and Approve on the right. With `askReason` on
   the card, Deny first opens a field for the reason. Hidden from agents (from the core). */
function ApprovalActions(inputProps: Omit<ComponentProps<typeof ApprovalActionsPrimitive>, "autoFocus"> & { allowAlways?: boolean; autoFocus?: boolean | "deny"; leadingAction?: JSX.Element }) {
  const props = omit(inputProps, "class", "allowAlways", "autoFocus", "leadingAction")
  const { api } = useApproval()
  const approveRef = { current: null as HTMLButtonElement | null }
  const denyRef = { current: null as HTMLButtonElement | null }
  const reasonRef = { current: null as HTMLTextAreaElement | null }
  const id = createUniqueId()
  return (
    <ApprovalActionsPrimitive
      class={withClass(
        cn(
          "flex flex-col border-t border-border/70 bg-[color-mix(in_oklab,var(--muted)_45%,transparent)] px-[var(--approval-pad)] py-2.5",
          "dark:bg-[color-mix(in_oklab,var(--muted)_30%,transparent)]",
        ),
        inputProps.class,
      )}
      {...props}
    >
      {(state) => (
        <ActionsContent
          state={state}
          api={api}
          allowAlways={(inputProps.allowAlways ?? false)}
          autoFocus={(inputProps.autoFocus ?? false)}
          leadingAction={inputProps.leadingAction}
          refs={{ approveRef, denyRef, reasonRef }}
          id={id}
        />
      )}
    </ApprovalActionsPrimitive>
  )
}

type ActionsState = { stage: "ask" | "reason"; risk: ApprovalRiskLevel; always: boolean; reason: string; status: ApprovalStatus }

function ActionsContent(inputProps: {
  state: ActionsState
  api: ReturnType<typeof useApproval>["api"]
  allowAlways: boolean
  autoFocus: boolean | "deny"
  leadingAction?: JSX.Element
  refs: { approveRef: { current: HTMLButtonElement | null }; denyRef: { current: HTMLButtonElement | null }; reasonRef: { current: HTMLTextAreaElement | null } }
  id: string
}) {
  const high = () => inputProps.state.risk === "high"
  const asking = () => inputProps.state.stage === "reason"
  /* The default button takes focus when the card arrives (if asked), and the reason field when it opens. */
  createEffect(() => [], () => {
    if (inputProps.autoFocus && inputProps.state.status === "pending") (inputProps.autoFocus === "deny" || high() ? inputProps.refs.denyRef : inputProps.refs.approveRef).current?.focus({ preventScroll: true })
  })
  createEffect(() => [asking(), inputProps.refs.reasonRef], () => {
    if (asking()) inputProps.refs.reasonRef.current?.focus({ preventScroll: true })
  })
  return (
    <>
      <ApprovalReveal open={asking()}>
        <div class="pt-0.5 pb-2.5">
          <Textarea
            ref={(el) => { inputProps.refs.reasonRef.current = el }}
            aria-label="Why not? (optional)"
            placeholder="Why not? (optional)"
            value={inputProps.state.reason}
            onValueChange={(value) => inputProps.api.setReason(value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) inputProps.api.deny()
              if (e.key === "Escape") inputProps.api.back()
            }}
            class="min-h-[60px]"
          />
        </div>
      </ApprovalReveal>
      <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        {inputProps.leadingAction}
        {inputProps.allowAlways && !asking() && (
          <label for={`${inputProps.id}-always`} class="me-auto flex min-w-0 cursor-pointer items-center gap-2 text-[12.5px] leading-none text-muted-foreground select-none hover:text-foreground">
            <Checkbox id={`${inputProps.id}-always`} checked={inputProps.state.always} onCheckedChange={(checked) => inputProps.api.setAlways(checked === true)} class="[--checkbox-size:16px] [--checkbox-radius:4.5px]" />
            Always allow this action
          </label>
        )}
        <div class="ms-auto flex shrink-0 items-center gap-2">
          {asking() ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => inputProps.api.back()}>
                Back
              </Button>
              <Button size="sm" variant="destructive" onClick={(e) => inputProps.api.deny(undefined, e)}>
                Deny
              </Button>
            </>
          ) : (
            <>
              <Button ref={(el) => { inputProps.refs.denyRef.current = el }} size="sm" data-action="deny" onClick={(e) => inputProps.api.pressDeny(e)}>
                Deny
              </Button>
              <Button
                ref={(el) => { inputProps.refs.approveRef.current = el }}
                size="sm"
                data-action="approve"
                variant={high() ? "destructive" : "primary"}
                onClick={(e) => inputProps.api.approve(e)}
              >
                Approve
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  )
}

export {
  Approval,
  ApprovalActions,
  ApprovalBody,
  ApprovalDescription,
  ApprovalDetails,
  ApprovalIcon,
  ApprovalRisk,
  ApprovalSummary,
  ApprovalTarget,
  ApprovalTitle,
}
