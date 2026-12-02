<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import type { parts } from "./parts"
  import type { ApprovalRequest } from "$lib/components/keyframery/core/approval-core"

  export type ApprovalProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, "title" | "autofocus" | "children"> &
    SpeedProps & {
      title?: string | Snippet
      description?: string | Snippet
      target?: string | Snippet
      allowAlways?: boolean
      autoFocus?: boolean | "deny"
      leadingAction?: Snippet
      request?: ApprovalRequest
      children?: Snippet
    }
</script>

<script lang="ts">
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { setContext } from "svelte"

  import { approval } from "$lib/components/keyframery/core/approval-core"
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  import ApprovalActions from "./approval-actions.svelte"
  import ApprovalBody from "./approval-body.svelte"
  import ApprovalDescription from "./approval-description.svelte"
  import ApprovalDetails from "./approval-details.svelte"
  import ApprovalIcon from "./approval-icon.svelte"
  import ApprovalRisk from "./approval-risk.svelte"
  import ApprovalSummary from "./approval-summary.svelte"
  import ApprovalTarget from "./approval-target.svelte"
  import ApprovalTitle from "./approval-title.svelte"

  let {
    speed, title, description, target, risk, status = $bindable(), defaultStatus, onStatusChange, askReason,
    resolvedAt, onApprove, onDeny, allowAlways = false, autoFocus = false, leadingAction, request,
    children, class: className, ...rest
  }: ApprovalProps = $props()

  const id = $props.id()
  const handle = usePrimitive(approval, () => ({
    id,
    risk: risk ?? request?.risk,
    status: status ?? request?.status,
    defaultStatus,
    askReason,
    resolvedAt: resolvedAt ?? request?.resolvedAt,
    onStatusChange: (next, details) => {
      onStatusChange?.(next, details)
      if (!details.canceled) status = next
    },
    onApprove: (details) => {
      onApprove?.(details)
      request?.approve({ always: details.always })
    },
    onDeny: (reason) => {
      onDeny?.(reason)
      request?.deny(reason)
    },
  }))
  setContext(approval, handle)
  const root = usePart(handle, "root")
  const heading = $derived(title ?? request?.title)
  const sentence = $derived(description ?? request?.description)
  const control = $derived(target ?? request?.target)
  const base = cn(
    "group/approval animate-[kf-approval-in_calc(420ms*var(--kf-speed,1))_var(--ease-spring)_backwards] motion-reduce:animate-none",
    "@container w-full min-w-0 overflow-hidden rounded-[var(--approval-radius,14px)] bg-[var(--approval-face,var(--card))] text-card-foreground",
    "shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_8px_24px_-12px_rgb(0_0_0/0.7)]",
    "[--approval-tone:var(--approval-accent,var(--foreground))] data-[risk=low]:[--approval-tone:var(--approval-accent,var(--muted-foreground))] data-[risk=high]:[--approval-tone:var(--approval-accent,var(--destructive))]",
    "[--approval-pad:var(--approval-inset,14px)]",
  )
</script>

{#snippet copy(value: string | Snippet | undefined)}
  {#if typeof value === "function"}{@render value()}{:else}{value}{/if}
{/snippet}

{#snippet content()}
  <div class="flex min-w-0 items-start gap-3 p-[var(--approval-pad)]">
    <ApprovalIcon />
    <div class="flex min-w-0 flex-1 items-center gap-3 self-center">
      <ApprovalTitle class="flex-1">{@render copy(heading)}</ApprovalTitle>
      <span class="grid shrink-0 justify-items-end *:col-start-1 *:row-start-1">
        <ApprovalRisk />
        <ApprovalSummary />
      </span>
    </div>
  </div>
  <ApprovalBody>
    {#if sentence || control || children}
      <div class="-mt-1.5 flex min-w-0 flex-col gap-2.5 ps-[calc(var(--approval-pad)+2.75rem)] @max-[24rem]:ps-[var(--approval-pad)] @max-[24rem]:mt-0 pe-[var(--approval-pad)] pb-[var(--approval-pad)]">
        {#if sentence}<ApprovalDescription>{@render copy(sentence)}</ApprovalDescription>{/if}
        {#if control}<ApprovalTarget>{@render copy(control)}</ApprovalTarget>{/if}
        {#if children}<ApprovalDetails>{@render children()}</ApprovalDetails>{/if}
      </div>
    {/if}
    <ApprovalActions {allowAlways} {autoFocus} {leadingAction} />
  </ApprovalBody>
{/snippet}

<MotionSpeed {speed}>
  {#if root.present}
    <Part tag="div" part={root} props={{ ...rest, class: cn(base, className), children: content }} />
  {/if}
</MotionSpeed>

<style>
  :global {
    @keyframes kf-approval-in{from{opacity:0;translate:0 calc(4px + 8px*var(--kf-flourish,1));scale:calc(0.985 - 0.015*var(--kf-flourish,1));filter:blur(calc(4px*var(--kf-flourish,1)))}}
    @keyframes kf-approval-answer{from{opacity:0;translate:0 calc(6px*var(--kf-flourish,1));filter:blur(calc(3px*var(--kf-flourish,1)))}}
    @keyframes kf-approval-draw{from{stroke-dashoffset:1}}
    @keyframes kf-approval-pop{from{scale:calc(1 - 0.6*var(--kf-flourish,1));opacity:0}}
  }
</style>
