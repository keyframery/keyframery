<script lang="ts">
  /* An approval the person answers in place: what Ask wants to do, Decline, and the verb that does it. */
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { setContext } from "svelte"

  import { ApprovalDescription, ApprovalTitle, type ApprovalRequest } from "$lib/components/keyframery/approval"
  import { approval, type ApprovalOptions } from "$lib/components/keyframery/core/approval-core"

  import { approveAskTask, isRiskyChange, taskCanApproveAll } from "./agent"
  import DecisionActions from "./ask-decision-actions.svelte"
  import { approvalVerb } from "./ask-pointer-state.svelte"
  import { translate, useT } from "./i18n"

  let { request, closeOnEscape = true }: { request: ApprovalRequest; closeOnEscape?: boolean } = $props()
  const t = useT()
  const id = $props.id()
  let destructive = $derived(isRiskyChange(request.step) || /^Archives\b/.test(request.title))
  const handle = usePrimitive(approval, (): ApprovalOptions & { id: string } => ({
    id,
    status: request.status,
    risk: destructive ? "high" : "medium",
    onApprove: () => request.approve(),
    onDeny: (reason) => request.deny(reason),
  }))
  setContext(approval, handle)
  const root = usePart(handle, "root")
</script>

{#snippet content()}
  <div class="space-y-1 px-3 py-2.5">
    <ApprovalTitle class="whitespace-normal">{t("Needs your OK")}</ApprovalTitle>
    <ApprovalDescription class="max-h-[25dvh] overflow-y-auto whitespace-pre-wrap wrap-anywhere leading-5">
      {request.title}
    </ApprovalDescription>
  </div>
  <DecisionActions
    label={translate(t.language, approvalVerb(request))} {destructive} onEscape={closeOnEscape ? () => request.deny() : undefined}
    approveAll={taskCanApproveAll(request) ? () => approveAskTask(request) : undefined}
  />
{/snippet}

{#if root.present}
  <Part tag="div" part={root} props={{
    "data-agent-hidden": "",
    "data-ask-decision": "",
    class: "pointer-events-auto w-full min-w-0 overflow-hidden rounded-[10px] border border-border bg-popover text-start text-popover-foreground shadow-sm",
    children: content,
  }} />
{/if}
