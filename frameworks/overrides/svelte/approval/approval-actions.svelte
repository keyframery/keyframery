<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalActionsProps = Omit<PartProps<ComponentProps<typeof parts.Actions>>, "autofocus"> & {
    allowAlways?: boolean
    autoFocus?: boolean | "deny"
    leadingAction?: Snippet
  }
</script>

<script lang="ts">
  import { onMount, tick } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { cn } from "$lib/utils"
  import ApprovalReveal from "./approval-reveal.svelte"
  import { parts, useApproval } from "./parts"

  let { allowAlways = false, autoFocus = false, leadingAction, class: className, ...rest }: ApprovalActionsProps = $props()
  const { api, state: initialState } = useApproval()
  const id = $props.id()
  let controls: HTMLDivElement | undefined = $state()

  onMount(() => {
    if (autoFocus && initialState.status === "pending") {
      const action = autoFocus === "deny" || initialState.risk === "high" ? "deny" : "approve"
      controls?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)?.focus({ preventScroll: true })
    }
  })

  function focusReason(open: boolean) {
    if (open) void tick().then(() => controls?.querySelector("textarea")?.focus({ preventScroll: true }))
  }

  function onReasonKey(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) api.deny()
    if (event.key === "Escape") api.back()
  }

  const base = cn(
    "flex flex-col border-t border-border/70 bg-[color-mix(in_oklab,var(--muted)_45%,transparent)] px-[var(--approval-pad)] py-2.5",
    "dark:bg-[color-mix(in_oklab,var(--muted)_30%,transparent)]",
  )
</script>

<parts.Actions {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {@const asking = state.stage === "reason"}
    <div bind:this={controls} data-agent-hidden="" data-slot="approval-controls" class="contents">
      <ApprovalReveal open={asking}>
        <div class="pt-0.5 pb-2.5">
          <Textarea
            aria-label="Why not? (optional)"
            placeholder="Why not? (optional)"
            value={state.reason}
            onValueChange={api.setReason}
            onkeydown={onReasonKey}
            class="min-h-[60px]"
            {@attach () => focusReason(asking)}
          />
        </div>
      </ApprovalReveal>
      <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        {@render leadingAction?.()}
        {#if allowAlways && !asking}
          <label for={`${id}-always`} class="me-auto flex min-w-0 cursor-pointer items-center gap-2 text-[12.5px] leading-none text-muted-foreground select-none hover:text-foreground">
            <Checkbox
              id={`${id}-always`}
              checked={state.always}
              onCheckedChange={(checked) => api.setAlways(checked === true)}
              class="[--checkbox-size:16px] [--checkbox-radius:4.5px]"
            />
            Always allow this action
          </label>
        {/if}
        <div class="ms-auto flex shrink-0 items-center gap-2">
          <Button
            size="sm"
            variant={asking ? "ghost" : "default"}
            data-action={asking ? undefined : "deny"}
            onclick={(event) => {
              if (asking) api.back()
              else api.pressDeny(event)
            }}
          >
            {asking ? "Back" : "Deny"}
          </Button>
          <Button
            size="sm"
            variant={asking || state.risk === "high" ? "destructive" : "primary"}
            data-action={asking ? undefined : "approve"}
            onclick={(event) => {
              if (asking) api.deny(undefined, event)
              else api.approve(event)
            }}
          >
            {asking ? "Deny" : "Approve"}
          </Button>
        </div>
      </div>
    </div>
  {/snippet}
</parts.Actions>
