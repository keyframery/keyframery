<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalSummaryProps = PartProps<ComponentProps<typeof parts.Summary>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import AnswerMark from "./answer-mark.svelte"
  import ApprovalAgo from "./approval-ago.svelte"
  import { parts } from "./parts"

  let { class: className, children: content, ...rest }: ApprovalSummaryProps = $props()
  const base = cn(
    "animate-[kf-approval-answer_calc(360ms*var(--kf-speed,1))_var(--ease-spring)_calc(80ms*var(--kf-speed,1))_backwards] motion-reduce:animate-none",
    "flex h-5 items-center gap-1 text-[12.5px] leading-none font-medium whitespace-nowrap [&_[data-slot=approval-mark]]:size-3.5",
    "data-[status=approved]:text-[color:var(--approval-success,color-mix(in_oklch,oklch(0.62_0.16_150)_85%,var(--foreground)))] dark:data-[status=approved]:text-[color:var(--approval-success,oklch(0.62_0.16_150))]",
    "data-[status=denied]:text-muted-foreground [&_[data-slot=approval-ago]]:font-normal [&_[data-slot=approval-ago]]:text-muted-foreground",
  )
</script>

<parts.Summary {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      <AnswerMark status={state.status} />
      <span>{state.status === "approved" ? "Approved" : "Denied"}</span>
      {#if state.resolvedAt !== undefined}<ApprovalAgo at={state.resolvedAt} />{/if}
    {/if}
  {/snippet}
</parts.Summary>
